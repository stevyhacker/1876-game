import StoreKit
import Foundation

@MainActor
final class Store {
    private weak var screen: GameViewController?
    private let prefix = Bundle.main.bundleIdentifier! + "."
    private var updates: Task<Void,Never>?
    private var pending = false
    private var allowed: [String] {
        switch Bundle.main.infoDictionary?["GameID"] as? String {
        case "odbrana": return ["campaign", "chronicles"]
        case "katun": return ["valley"]
        case "junak": return ["adventure"]
        default: return []
        }
    }

    init(game: GameViewController) {
        screen = game
        updates = Task { [weak self] in
            for await incoming in Transaction.updates {
                guard let self, case .verified(let tx) = incoming,
                      self.allowed.contains(where: { tx.productID == self.prefix + $0 }) else { continue }
                await self.refresh()
                await tx.finish()
            }
        }
    }
    deinit { updates?.cancel() }

    private func refresh() async {
        var granted: [String] = []
        for await signed in Transaction.currentEntitlements {
            guard case .verified(let tx) = signed, tx.revocationDate == nil,
                  tx.productType == .nonConsumable,
                  let id = allowed.first(where: { tx.productID == prefix + $0 }) else { continue }
            granted.append(id)
        }
        UserDefaults.standard.set(granted, forKey: "owned")
        screen?.signal("owned", payload: granted)
    }

    func handle(_ type: String, _ value: String) {
        guard !pending else { return }
        pending = true
        Task {
            defer { pending = false }
            do {
                if type == "restore" { try await AppStore.sync() }
                if type == "buy" {
                    guard allowed.contains(value),
                          let product = try await Product.products(for: [prefix+value]).first,
                          product.type == .nonConsumable else {
                        screen?.signal("store-error")
                        return
                    }
                    switch try await product.purchase() {
                    case .success(.verified(let tx)):
                        await refresh()
                        await tx.finish()
                    case .pending, .userCancelled: break
                    default: screen?.signal("store-error")
                    }
                } else { await refresh() }
            } catch {
                screen?.signal("store-error")
            }
        }
    }
}

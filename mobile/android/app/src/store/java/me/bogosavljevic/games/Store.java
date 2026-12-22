package me.bogosavljevic.games;

import android.util.Base64;
import com.android.billingclient.api.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Optional non-consumables. Never compiled into full-access test APKs. */
final class Store implements PurchasesUpdatedListener {
    private final GameActivity game;
    private final BillingClient client;
    private final Set<String> products;
    private boolean closed, connecting, showing;

    Store(GameActivity game) {
        this.game = game;
        String name = game.getPackageName().replace(".debug", "");
        products = switch (name) {
            case "me.bogosavljevic.odbrana" -> new HashSet<>(Arrays.asList("campaign","chronicles"));
            case "me.bogosavljevic.katun" -> Collections.singleton("valley");
            case "me.bogosavljevic.junak" -> Collections.singleton("adventure");
            default -> Collections.emptySet();
        };
        client = BillingClient.newBuilder(game).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }
    private boolean ok(BillingResult result) {
        return result.getResponseCode() == BillingClient.BillingResponseCode.OK;
    }
    private void error() { if (!closed) game.runOnUiThread(() -> game.event("store-error")); }
    void handle(String command, String value) {
        if (closed || showing || connecting) return;
        if (BuildConfig.PLAY_PUBLIC_KEY.isEmpty()) {
            if (!"inventory".equals(command)) error();
            return;
        }
        if (client.isReady()) {
            if ("buy".equals(command) && products.contains(value)) buy(value); else query();
            return;
        }
        connecting = true;
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                connecting = false;
                if (!closed && ok(result)) handle(command,value); else error();
            }
            @Override public void onBillingServiceDisconnected() { connecting = false; }
        });
    }

    private void buy(String id) {
        showing = true;
        var product = QueryProductDetailsParams.Product.newBuilder().setProductId(id)
            .setProductType(BillingClient.ProductType.INAPP).build();
        var params = QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(product)).build();
        client.queryProductDetailsAsync(params, (result, response) -> game.runOnUiThread(() -> {
            if (closed) return;
            var items = response.getProductDetailsList();
            if (!ok(result) || items.isEmpty()) { showing = false; error(); return; }
            var item = items.get(0);
            var price = item.getOneTimePurchaseOfferDetails();
            if (!item.getProductId().equals(id) || price == null) { showing = false; error(); return; }
            var entry = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(item);
            if (price.getOfferToken() != null) entry.setOfferToken(price.getOfferToken());
            var request = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(entry.build())).build();
            if (!ok(client.launchBillingFlow(game, request))) { showing = false; error(); }
        }));
    }

    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> incoming) {
        showing = false;
        if (closed || result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) return;
        if (ok(result) || result.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) query();
        else error();
    }
    private boolean valid(Purchase p) {
        if (!game.getPackageName().equals(p.getPackageName()) || p.getPurchaseState() != Purchase.PurchaseState.PURCHASED)
            return false;
        try {
            var publicKey = new X509EncodedKeySpec(Base64.decode(BuildConfig.PLAY_PUBLIC_KEY, Base64.DEFAULT));
            var verifier = Signature.getInstance("SHA1withRSA");
            verifier.initVerify(KeyFactory.getInstance("RSA").generatePublic(publicKey));
            verifier.update(p.getOriginalJson().getBytes(StandardCharsets.UTF_8));
            return verifier.verify(Base64.decode(p.getSignature(), Base64.DEFAULT));
        } catch (Exception ignored) { return false; }
    }
    private void query() {
        var request = QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build();
        client.queryPurchasesAsync(request, (result, list) -> {
            if (closed) return;
            if (!ok(result)) { error(); return; }
            Set<String> grants = new HashSet<>();
            for (Purchase p : list) {
                if (!valid(p) || !products.containsAll(p.getProducts())) continue;
                grants.addAll(p.getProducts());
                if (!p.isAcknowledged()) {
                    var ack = AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build();
                    client.acknowledgePurchase(ack, status -> { if (!ok(status)) error(); });
                }
            }
            game.runOnUiThread(() -> { if (!closed) game.owned(grants); });
        });
    }
    void close() { closed = true; client.endConnection(); }
}

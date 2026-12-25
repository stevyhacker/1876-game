// Browser tests measure the game's mixer, never the microphone.
export function probe() {
  const result = (window.audioMeter = { peak: 0, musicPeak: 0, tracks: 0, samples: [], notes: 0 });
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (...args) {
    const to = connect.apply(this, args);
    const song = this instanceof MediaElementAudioSourceNode;
    if (song) {
      result.tracks++;
      window.song = this.mediaElement;
    }
    if (song || args[0] === this.context.destination) {
      // Measure the accompaniment after its volume control, separately from effects.
      const key = song ? 'musicPeak' : 'peak';
      const meter = this.context.createAnalyser();
      meter.fftSize = 4096;
      const data = new Float32Array(meter.fftSize);
      connect.call(song ? args[0] : this, meter);
      setInterval(() => {
        meter.getFloatTimeDomainData(data);
        for (let i = 0; i < data.length; i++) result[key] = Math.max(result[key], Math.abs(data[i]));
      }, 20);
    }
    return to;
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (this.buffer?.sampleRate === 24000) result.samples.push(this.buffer.length);
    else result.notes++;
    return start.apply(this, args);
  };
  const note = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    result.notes++;
    return note.apply(this, args);
  };
}

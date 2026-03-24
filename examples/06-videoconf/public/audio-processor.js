/**
 * AudioWorklet processor that captures PCM samples from the microphone
 * and batches them into ~100ms chunks before posting to the main thread.
 *
 * Registration name: "audio-capture"
 * Input:  mono channel from MediaStreamSource
 * Output: Float32Array chunks via port.postMessage
 */
class AudioCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = [];
    // 1600 samples = 100ms at 16 kHz
    this._bufferSize = 1600;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input) return true;

    for (let i = 0; i < input.length; i++) {
      this._buffer.push(input[i]);
    }

    if (this._buffer.length >= this._bufferSize) {
      const chunk = new Float32Array(this._buffer.splice(0, this._bufferSize));
      this.port.postMessage(chunk, [chunk.buffer]);
    }

    return true;
  }
}

registerProcessor("audio-capture", AudioCaptureProcessor);

// Keep the mix clean: the retro sound effects are recorded very loud, and two or
// three of them on top of the music add up past full scale and crackle.
// A limiter (compressor) on the master output plus a lower master volume stops that.
export function tameAudio(scene, volume = 0.7) {
  const sm = scene.sound;
  if (!sm.context || !sm.masterVolumeNode || sm.__tamed) return;
  const ctx = sm.context;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12; // dB: start squashing well before clipping
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  sm.masterVolumeNode.disconnect();
  sm.masterVolumeNode.connect(limiter);
  limiter.connect(ctx.destination);
  sm.volume = volume;
  sm.masterVolumeNode.gain.value = volume; // applies even before the audio is unlocked by a click
  sm.__tamed = true;
}

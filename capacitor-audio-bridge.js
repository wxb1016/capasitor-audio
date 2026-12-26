/**
 * Capacitor Native Audio & Text-to-Speech Bridge untuk Orbita 3D
 * Menyokong Bahasa Inggeris (en-US), Bahasa Arab (ar-SA) & Bahasa Melayu (ms-MY)
 */
(function () {
  "use strict";

  const isCapacitorNative =
    typeof window !== "undefined" &&
    window.Capacitor &&
    typeof window.Capacitor.isNativePlatform === "function" &&
    window.Capacitor.isNativePlatform();

  // 1. Buka kunci Web Audio API (SFX) pada sentuhan pertama skrin telefon
  const unlockMobileAudio = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const tempCtx = new AudioCtx();
      if (tempCtx.state === "suspended") {
        tempCtx.resume().catch(() => {});
      }
    }
    document.removeEventListener("touchstart", unlockMobileAudio);
    document.removeEventListener("click", unlockMobileAudio);
  };
  document.addEventListener("touchstart", unlockMobileAudio, { passive: true });
  document.addEventListener("click", unlockMobileAudio, { passive: true });

  // 2. Fungsi Native TTS menggunakan @capacitor-community/text-to-speech
  async function speakNativeCapacitor(text, langCode = "en", rate = 0.9, btnEl = null) {
    const TTS = window.Capacitor?.Plugins?.TextToSpeech;
    if (!TTS) return false;

    const cleanText = String(text)
      .replace(/___+/g, "blank")
      .replace(/→/g, ". ")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .trim();

    if (!cleanText) return true;

    const localeMap = {
      en: "en-US",
      ar: "ar-SA",
      ms: "ms-MY"
    };

    try {
      await TTS.stop().catch(() => {});
      document.querySelectorAll(".audio-btn.speaking").forEach((b) => b.classList.remove("speaking"));
      if (btnEl) btnEl.classList.add("speaking");

      await TTS.speak({
        text: cleanText,
        lang: localeMap[langCode] || "en-US",
        rate: Number(rate) || 0.9,
        pitch: 1.0,
        volume: 1.0,
        category: "ambient"
      });
    } catch (err) {
      // Fallback ke Bahasa Indonesia jika enjin suara Melayu tiada pada peranti Android lama
      if (langCode === "ms") {
        try {
          await TTS.speak({
            text: cleanText,
            lang: "id-ID",
            rate: Number(rate) || 0.9,
            pitch: 1.0,
            volume: 1.0
          });
        } catch (_) {}
      }
      console.warn("Capacitor TTS fallback/error:", err);
    } finally {
      if (btnEl) btnEl.classList.remove("speaking");
    }

    return true;
  }

  // 3. Eksport ke global supaya boleh dipanggil dari HTML utama
  window.CapacitorAudioBridge = {
    isNative: isCapacitorNative,
    speak: speakNativeCapacitor,
    stop: async () => {
      const TTS = window.Capacitor?.Plugins?.TextToSpeech;
      if (TTS) await TTS.stop().catch(() => {});
    }
  };
})();

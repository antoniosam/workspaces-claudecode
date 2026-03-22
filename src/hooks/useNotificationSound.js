import { useRef, useCallback } from 'react';

/**
 * Hook para reproducir sonido de notificación
 * Genera un tono simple usando Web Audio API
 */
export function useNotificationSound() {
  const audioContextRef = useRef(null);

  const playSound = useCallback(() => {
    try {
      // Crear AudioContext si no existe
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }

      const audioContext = audioContextRef.current;

      // Crear oscilador para el tono
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      // Conectar nodos
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Configurar tono (frecuencia de 800 Hz - tono agradable)
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);

      // Configurar volumen con fade out
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      // Reproducir
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);

      console.log('Notification sound played');
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }, []);

  return { playSound };
}

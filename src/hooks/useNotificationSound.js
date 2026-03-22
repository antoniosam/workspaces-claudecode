import { useRef, useCallback } from 'react';
import notificationSound from '../../sounds/confident-543.mp3';

/**
 * Hook para reproducir sonido de notificación
 * Reproduce un archivo de audio MP3
 */
export function useNotificationSound() {
  const audioRef = useRef(null);

  const playSound = useCallback(() => {
    try {
      // Crear elemento de audio si no existe
      if (!audioRef.current) {
        audioRef.current = new Audio(notificationSound);
        audioRef.current.volume = 0.5; // Volumen al 50%
      }

      // Resetear el audio si ya estaba reproduciéndose
      audioRef.current.currentTime = 0;

      // Reproducir el sonido
      audioRef.current.play().catch(error => {
        console.error('Error playing notification sound:', error);
      });

      console.log('Notification sound played');
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }, []);

  return { playSound };
}

# Claude Launcher

Workspace manager para Claude Code con soporte de múltiples proyectos y sesiones.

## Requisitos previos (Windows)

Para que `node-pty` funcione en Windows, necesitas instalar:

### Visual Studio Build Tools

1. Descarga e instala [Visual Studio Build Tools](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022)
2. Durante la instalación, selecciona **"Desktop development with C++"**
3. Asegúrate de que incluye:
   - MSVC v143 (o superior)
   - Windows 10/11 SDK

### Alternativa rápida con Chocolatey

```powershell
choco install visualstudio2022buildtools --package-parameters "--add Microsoft.VisualStudio.Workload.VCTools"
```

## Instalación

```bash
cd claude-launcher
npm install
npm run rebuild  # Solo en Windows, después de instalar Build Tools
```

## Desarrollo

```bash
npm run dev
```

Esto iniciará:
- Vite dev server en puerto 5173
- Electron app conectada al servidor

## Build para producción

### Crear ejecutable para Windows

```bash
npm run build:win
```

Esto generará un instalador NSIS en la carpeta `release/`.

### Otras plataformas

```bash
npm run build:mac    # Para macOS (DMG)
npm run build:linux  # Para Linux (AppImage)
```

### Notas importantes antes de crear el ejecutable:

1. **Compilar node-pty**: Antes de hacer el build, asegúrate de que `node-pty` esté compilado correctamente:
   ```bash
   npm run rebuild
   ```

2. **Icono de la aplicación** (opcional): Crea una carpeta `build/` en la raíz del proyecto y agrega:
   - `icon.ico` para Windows (256x256 px)
   - `icon.icns` para macOS
   - `icon.png` para Linux (512x512 px)

   Si no tienes iconos, el build funcionará pero usará el ícono por defecto de Electron.

3. **Ejecutar el build**:
   ```bash
   npm run build:win
   ```

4. **Ubicación del ejecutable**: El instalador estará en `release/Claude Launcher Setup X.X.X.exe`

## Estructura

```
claude-launcher/
├── electron/          # Proceso principal de Electron
│   ├── main.js       # Entry point
│   ├── preload.js    # Bridge IPC seguro
│   └── pty-manager.js # Gestión de terminales
├── src/              # React app
│   ├── components/   # Componentes UI
│   └── store/        # Estado global (Zustand)
└── dist/             # Build de producción
```

## Troubleshooting

### Error: "Could not find any Visual Studio installation"

Instala Visual Studio Build Tools (ver arriba) y ejecuta `npm run rebuild`.

### La terminal no se muestra

Verifica que `node-pty` se compiló correctamente con `npm run rebuild`.

## Créditos

### Sonido de notificación

El sonido de notificación utilizado en esta aplicación proviene de [NotificationSounds.com](https://notificationsounds.com/notification-sounds/confident-543) - "Confident" (ID: 543).

Licencia: Uso libre para proyectos personales y comerciales.

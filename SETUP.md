# Guía de Configuración - Claude Launcher

## ⚠️ Requisito IMPORTANTE para Windows

Antes de poder ejecutar la aplicación, **debes instalar Visual Studio Build Tools** para compilar `node-pty`:

### Opción 1: Instalación Manual
1. Descarga [Visual Studio Build Tools 2022](https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022)
2. Ejecuta el instalador
3. Selecciona **"Desktop development with C++"**
4. Asegúrate de incluir:
   - MSVC v143 o superior
   - Windows 10/11 SDK
5. Instala (puede tardar varios minutos)

### Opción 2: Con Chocolatey (más rápido)
```powershell
# Ejecutar PowerShell como Administrador
choco install visualstudio2022buildtools --package-parameters "--add Microsoft.VisualStudio.Workload.VCTools"
```

## 📦 Instalación del Proyecto

Una vez que tengas las Build Tools instaladas:

```bash
cd claude-launcher

# Instalar dependencias
npm install

# Compilar node-pty para Electron
npm run rebuild
```

Si `npm run rebuild` falla, verifica que Visual Studio Build Tools está correctamente instalado.

## 🚀 Ejecutar en Desarrollo

```bash
npm run dev
```

Esto iniciará:
1. El servidor de desarrollo de Vite (React UI)
2. La aplicación Electron conectada al servidor

## 📝 Uso de la Aplicación

### Primera vez:
1. Click en "Nuevo Proyecto"
2. Ingresa un nombre (ej: "cadena24")
3. Ingresa la ruta completa del directorio (ej: `C:\All\dev\cadena24`)
4. Click en "Agregar"

### Sesiones de terminal:
- Al seleccionar un proyecto, se abre una terminal automáticamente
- Se ejecuta `claude` en el directorio del proyecto
- Click en el botón **+** para agregar más terminales
- Click en **×** en una tab para cerrarla

### Gestión de proyectos:
- Hover sobre un proyecto y click en **×** para eliminarlo
- Los proyectos se guardan en `localStorage` del navegador

## 🏗️ Build para Producción

```bash
npm run build
```

El ejecutable se generará en `release/`:
- Windows: `.exe` en `release/win-unpacked/`
- Instalador: `release/claude-launcher Setup X.X.X.exe`

## 🐛 Troubleshooting

### Error: "Could not find any Visual Studio installation"
→ Instala Visual Studio Build Tools (ver arriba) y ejecuta `npm run rebuild`

### Error: "node-gyp rebuild failed"
→ Asegúrate de tener las herramientas de C++ instaladas en Visual Studio Build Tools

### La terminal no se muestra
→ Verifica que `node-pty` se compiló correctamente: `npm run rebuild`

### El comando `claude` no funciona
→ Verifica que Claude Code CLI está instalado globalmente: `npm install -g @anthropic/claude-code`

## 📂 Estructura del Proyecto

```
claude-launcher/
├── electron/              # Proceso principal de Electron
│   ├── main.js           # Entry point, window creation
│   ├── preload.js        # IPC bridge seguro
│   └── pty-manager.js    # Gestión de pseudoterminales
├── src/                  # React app (UI)
│   ├── components/
│   │   ├── Sidebar.jsx
│   │   ├── ProjectItem.jsx
│   │   ├── TerminalTabs.jsx
│   │   └── Terminal.jsx
│   ├── store/
│   │   └── projects.js   # Estado global con Zustand
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## 🎨 Personalización

### Cambiar colores de proyecto:
Edita [`src/store/projects.js`](src/store/projects.js) - propiedad `color` al agregar proyectos.

### Cambiar shell por defecto:
Edita [`electron/pty-manager.js`](electron/pty-manager.js) - modifica la detección de shell.

### Cambiar comando de inicio:
Edita [`electron/pty-manager.js`](electron/pty-manager.js) - línea con `ptyProcess.write('claude\r')`.

## 🔄 Próximas Features (v0.2+)

- [ ] Diálogo nativo para seleccionar directorio
- [ ] Persistencia con `electron-store` (reemplazar localStorage)
- [ ] Settings: cambiar shell, font size, tema
- [ ] Atajos de teclado
- [ ] Indicador visual de sesión activa/inactiva
- [ ] Soporte para múltiples shells (bash, zsh, PowerShell, cmd)

## 📄 Licencia

MIT - Usa y modifica libremente

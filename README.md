# Lexi

A powerful macOS desktop application for AI-powered speech-to-text transcription with automatic text insertion at cursor position.

## Overview

Lexi is an Electron-based speech-to-text application that uses OpenAI's Whisper API to transcribe audio in real-time. It features a beautiful, modern UI with glass morphism design and provides seamless integration with your workflow by automatically typing transcribed text wherever your cursor is positioned.

## Features

### Core Functionality

- **AI-Powered Transcription**: Uses OpenAI Whisper-1 model for accurate speech-to-text conversion
- **Real-time Audio Recording**: Captures audio from your microphone with visual feedback
- **Automatic Text Insertion**: Types transcribed text directly at your cursor position in any application
- **Transcription History**: Maintains a log of up to 40 recent transcriptions
- **System Tray Integration**: Always accessible from your menu bar

### Recording Modes

Lexi offers three convenient ways to start recording:

1. **Press-and-Hold (Right Control Key)**: Hold down the Right Control key to record, release to stop and transcribe
2. **Toggle Mode (F9)**: Press F9 to start recording, press again to stop
3. **UI Button**: Click the microphone button in the application window

### User Interface

#### Dual View Modes

- **Expanded Mode** (330x460px): Full-featured panel with transcription log and controls
- **Mini Mode** (80x80px): Compact circular badge for minimal screen presence
- Toggle between modes using F10 or the 'M' keyboard shortcut

#### Visual States

- **Idle**: Gray microphone button - ready to record
- **Recording**: Red microphone button with animated wave visualization
- **Processing**: Blue microphone button - transcribing audio

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `F9` | Toggle recording on/off |
| `F10` | Show/hide application window |
| `Right Control` | Press-and-hold to record |
| `M` | Toggle between mini and expanded view |
| `L` | Clear transcription log |

### Transcription Log Features

- **History Management**: Keeps the last 40 transcriptions
- **Copy to Clipboard**: Click the copy button (⎘) on any transcription
- **Clear Log**: Use the clear button (✕) or press 'L'
- **Timestamps**: Each transcription is logged with its timestamp
- **Scrollable View**: Browse through your transcription history

## Technical Architecture

### Technologies Used

- **Electron** (v38.2.2): Cross-platform desktop framework
- **OpenAI Whisper API**: AI-powered speech recognition
- **uiohook-napi** (v1.5.4): Global keyboard hook for press-and-hold functionality
- **robotjs** (v0.6.0): Keyboard automation (fallback)
- **Axios** (v1.12.2): HTTP client for API requests
- **Web Audio API**: MediaRecorder for audio capture

### Application Structure

```
lexi/
├── main.js           # Main Electron process (app lifecycle, IPC, shortcuts)
├── preload.js        # Context bridge for secure IPC communication
├── package.json      # Project configuration and dependencies
└── src/
    ├── index.html    # Application UI structure
    ├── renderer.js   # Renderer process (UI logic, recording, transcription)
    └── styles.css    # Modern glass morphism styling
```

### Key Components

#### Main Process (main.js)

- **SpeechToTextApp Class**: Manages application lifecycle
- **Window Management**: Creates frameless, skip-taskbar window
- **System Tray**: Menu bar icon with context menu
- **Global Shortcuts**: F9 and F10 keyboard shortcuts
- **Control Key Listener**: uiohook integration for press-and-hold recording
- **Text Typing**: AppleScript System Events (primary) with robotjs fallback

#### Renderer Process (renderer.js)

- **SpeechToTextRenderer Class**: Handles UI and recording logic
- **Audio Recording**: Web Audio API MediaRecorder
- **Transcription**: OpenAI Whisper API integration
- **UI Management**: Mode switching, log rendering, notifications
- **Event Handling**: Button clicks, keyboard shortcuts, IPC events

#### Preload Script (preload.js)

- **Context Bridge**: Secure IPC communication between processes
- **Exposed APIs**: Toggle listening, Control key events, text typing

## Text Insertion Mechanism

Lexi uses a sophisticated approach to insert transcribed text:

1. **500ms Delay**: Allows time for the system to refocus the previous application
2. **AppleScript (Primary)**: Uses macOS System Events for reliable text insertion
   - Handles special characters and formatting
   - Escapes backslashes, quotes, newlines, and carriage returns
3. **robotjs (Fallback)**: Alternative typing method if AppleScript fails
   - 2ms keyboard delay for stability

## Installation & Setup

### Prerequisites

- macOS (optimized for macOS with AppleScript integration)
- Node.js and npm installed
- OpenAI API key with Whisper API access

### Installation Steps

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd lexi
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure your OpenAI API key:
   - Open `src/renderer.js`
   - Replace the `apiKey` value on line 10 with your OpenAI API key

4. Run the application:
   ```bash
   npm start
   ```

### Building for Distribution

Build a distributable macOS app:

```bash
npm run build-mac
```

The built application will be available in the `dist/` directory.

## Configuration

### Electron Builder

The application is configured to build a macOS DMG installer with:
- App ID: `com.vishnu.lexie`
- Product Name: `Lexie`
- Icon: `assets/icon.icns` (requires icon file)

### Transcription Settings

In `src/renderer.js`, the Whisper API is configured with:
- Model: `whisper-1`
- Language: `en` (English)
- Audio format: `audio/webm`

## Usage Workflow

1. **Launch Lexi**: The application starts in expanded mode
2. **Position Cursor**: Click in any text field where you want the transcription
3. **Start Recording**: Use any of the three recording methods
4. **Speak**: Speak clearly into your microphone
5. **Stop Recording**: Release Control key, press F9, or click the button
6. **Automatic Transcription**: Audio is sent to OpenAI Whisper
7. **Text Insertion**: Transcribed text automatically appears at cursor position
8. **Review History**: Check the log panel for past transcriptions

## Design Features

### Visual Design

- **Glass Morphism**: Backdrop blur with semi-transparent panels
- **Modern UI**: Inter font family with clean, minimal design
- **Dark Theme**: Optimized for reduced eye strain
- **Smooth Animations**: Transitions for mode switching and state changes
- **Responsive Feedback**: Visual indicators for all states

### User Experience

- **Always Available**: System tray icon for quick access
- **Non-intrusive**: Minimizes to tray instead of taskbar
- **Frameless Window**: Clean, modern appearance
- **Skip Taskbar**: Doesn't clutter your dock
- **Overlay Notifications**: Temporary feedback messages

## Security Considerations

**Important**: The current implementation has the OpenAI API key hardcoded in `src/renderer.js` (line 10). For production use, you should:

1. Move the API key to environment variables
2. Use a secure key management system
3. Implement a backend proxy to hide the API key
4. Consider implementing user authentication

## Permissions Required

### macOS Permissions

The application requires the following permissions:

- **Microphone Access**: To record audio
- **Accessibility**: For typing text using AppleScript System Events
  - Go to System Preferences → Security & Privacy → Privacy → Accessibility
  - Add Lexi to the allowed applications list

## Troubleshooting

### Text Not Typing

1. Ensure Accessibility permissions are granted
2. Check that the cursor is in an editable text field
3. Verify the application has focus on the correct window

### Recording Not Working

1. Check microphone permissions in System Preferences
2. Ensure no other application is using the microphone
3. Verify your microphone is properly connected

### Transcription Errors

1. Verify your OpenAI API key is valid
2. Check your internet connection
3. Ensure you have sufficient API credits
4. Speak clearly and reduce background noise

## Development

### Project Structure

- **main.js**: Electron main process, handles app lifecycle and system integration
- **preload.js**: Security layer between main and renderer processes
- **src/renderer.js**: UI logic, recording, and transcription
- **src/index.html**: Application markup
- **src/styles.css**: Styling with CSS custom properties

### Scripts

- `npm start`: Run the application in development mode
- `npm run build`: Build for distribution
- `npm run build-mac`: Build macOS DMG installer
- `npm run dist`: Alias for build

### Adding Features

The modular architecture makes it easy to extend:

- Add new keyboard shortcuts in `main.js` → `registerGlobalShortcuts()`
- Modify UI states in `src/renderer.js` → `setMode()`
- Customize styling via CSS custom properties in `src/styles.css`

## API Usage

### OpenAI Whisper API

Endpoint: `https://api.openai.com/v1/audio/transcriptions`

Request format:
```javascript
{
  file: audioBlob,    // audio/webm format
  model: "whisper-1",
  language: "en"
}
```

Response format:
```javascript
{
  text: "transcribed text here"
}
```

## Limitations

- **macOS Only**: Text insertion uses AppleScript, making it macOS-specific
- **English Only**: Currently configured for English language transcription only
- **Internet Required**: Requires active internet connection for API calls
- **API Costs**: Each transcription uses OpenAI API credits

## Future Enhancements

Potential improvements for future versions:

- [ ] Post analysis of transcribed text using an ai model
- [ ] Multiple language support
- [ ] Offline transcription mode
- [ ] Custom keyboard shortcut configuration
- [ ] Export transcription history
- [ ] Windows and Linux support
- [ ] Voice command recognition
- [ ] Real-time transcription streaming
- [ ] Local API key storage
- [ ] Customizable themes
- [ ] Pause/resume during recording

## License

GNU GENERAL PUBLIC LICENSE V3

## Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly on macOS
5. Submit a pull request

## Support

For issues, questions, or suggestions, please open an issue on the repository.

---

Built with Electron and powered by OpenAI Whisper API

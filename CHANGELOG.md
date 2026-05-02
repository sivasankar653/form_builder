# Changelog

All notable changes to the Enhanced Form Builder project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-05-02

### 🎉 Major Release: Multi-AI Provider Support & Advanced Chat Features

#### Added

**AI Integration**
- ✅ Multi-provider support: OpenAI, Anthropic, Google Gemini, Groq
- ✅ Custom endpoint support for OpenAI-compatible APIs
- ✅ AI Chat Assistant with conversation history
- ✅ Form generation from natural language descriptions
- ✅ Model selector dropdown with 15+ models
- ✅ Custom model input field for experimental models
- ✅ Auto-provider detection from selected model

**Usage Tracking & Rate Limiting**
- ✅ Real-time session usage monitoring (tokens/requests per minute)
- ✅ Provider-specific rate limit configuration
- ✅ Visual usage bars (green/orange/red) in chat interface
- ✅ Token estimation before sending requests
- ✅ Automatic usage reset every 60 seconds
- ✅ Per-provider rate limit display (TPM, RPM, RPD)
- ✅ Automatic retry with reduced tokens on limit errors

**API Key Management**
- ✅ Provider-specific API key storage in localStorage
- ✅ Auto-load provider key when switching models
- ✅ Separate storage: `formBuilder_aiApiKey_{provider}`
- ✅ Key visibility toggle in settings
- ✅ Clear/reset key functionality

**Chat Features**
- ✅ Free chat mode toggle (answers non-form questions)
- ✅ Conversation history with context awareness
- ✅ Typing indicators and loading states
- ✅ Message formatting with emoji support
- ✅ JSON response parsing for form actions
- ✅ Incomplete response detection
- ✅ Request size warnings for large inputs

**Advanced Configuration**
- ✅ Dynamic max_tokens (default 32,000)
- ✅ System prompt customization per mode
- ✅ Conversation context inclusion options
- ✅ Unlimited context toggle
- ✅ Full history toggle
- ✅ Settings panel with collapsible options

#### Changed

**Form Builder Core**
- ♻️ Refactored `buildAdvancedChatPrompt()` with explicit complete response instructions
- ♻️ Improved element creation validation with detailed error messages
- ♻️ Enhanced drag-and-drop feedback with visual indicators
- ♻️ Reorganized CSS into modular structure (6 files)

**UI/UX**
- ♻️ Consolidated AI settings into unified Settings panel
- ♻️ Improved model selector with provider grouping (optgroups)
- ♻️ Enhanced chat interface with usage statistics
- ♻️ Better responsive design for mobile devices
- ♻️ Improved accessibility with ARIA labels

**Performance**
- ♻️ Increased default max_tokens from 16,000 → 32,000
- ♻️ Added request debouncing for rapid changes
- ♻️ Optimized localStorage operations
- ♻️ Improved event delegation for memory efficiency

#### Fixed

**Bug Fixes**
- 🔧 Fixed Gemini API model selector ID mismatch (#ai-api-model)
- 🔧 Fixed Gemini v1beta endpoint with model name corrections
- 🔧 Fixed form import JSON parsing error (stringify before parse)
- 🔧 Fixed Groq model selection not switching provider
- 🔧 Fixed API key not persisting when changing models
- 🔧 Fixed incomplete Groq responses (increased max_tokens)
- 🔧 Fixed provider detection timing issues
- 🔧 Fixed session usage not resetting properly
- 🔧 Fixed rate limit warnings not displaying
- 🔧 Fixed conversation history not maintaining context

**API Proxy (ai-proxy.php)**
- 🔧 Fixed Google API endpoint with v1beta and latest suffix
- 🔧 Updated Groq models to: llama-3.1-8b-instant, llama-3.3-70b-instruct
- 🔧 Fixed max_tokens passing to all providers
- 🔧 Fixed response parsing for all provider formats
- 🔧 Fixed CORS header handling

#### Security

**Improvements**
- 🔒 Added Content-Type validation in API proxy
- 🔒 Added request size limits
- 🔒 Provider-specific key isolation
- 🔒 Removed API keys from error messages
- 🔒 HTTPS ready configuration

---

## [1.5.0] - 2026-04-15

### Added

- Auto-save functionality (30-second intervals)
- Version history with up to 20 previous versions
- Export form as JSON
- Import form from JSON
- QR code generation for form sharing
- Copy/paste element functionality with deep copy
- Quick preview modal
- Show JSON output feature
- Keyboard shortcuts reference (F1)
- Undo/Redo with 30-step history
- Context menu for elements (right-click)
- Form metadata (name, description, created date)
- Collapsible properties panel
- Better error messages

### Changed

- Improved form element UI with icons
- Better element type selection interface
- Enhanced validation rule interface
- Improved responsive design
- Refactored storage module for better organization
- Better undo/redo state management

### Fixed

- Auto-save not working on initial form creation
- Version history not saving metadata
- Export JSON not including all properties
- Import JSON not handling all element types
- Copy element not creating new IDs
- Keyboard shortcuts conflicting with browser defaults

---

## [1.0.0] - 2026-03-01

### Initial Release

#### Added

**Core Features**
- Drag-and-drop form builder interface
- 25+ form element types (input, textarea, select, checkbox, radio, etc.)
- Element property editor with full configuration options
- Multiple sections support with reordering
- Form preview functionality
- Live element updates

**Validation & Logic**
- Custom regex validation patterns
- Min/max constraints
- Email and URL validation presets
- Required field marking
- Custom validation error messages

**Conditional Logic**
- Show/hide fields based on conditions
- Field dependencies tracking
- Conditional validation support
- Complex condition groups

**UI Features**
- Light/Dark theme toggle
- Responsive design (mobile, tablet, desktop)
- Keyboard navigation support
- Accessibility features (ARIA labels)
- Toast notifications
- Modal dialogs for confirmations

**Keyboard Shortcuts**
- Ctrl+S: Quick save
- Ctrl+Z: Undo
- Ctrl+Y: Redo
- Alt+P: Preview
- Alt+J: Show JSON
- Delete: Remove element

**Storage**
- Browser localStorage support
- Form list management
- Form preview in modal

---

## Version History

| Version | Release Date | Status |
|---------|-------------|--------|
| 2.0.0   | 2026-05-02  | Current |
| 1.5.0   | 2026-04-15  | Stable |
| 1.0.0   | 2026-03-01  | Legacy |

---

## Upcoming Features (Roadmap)

### v2.1 (Next Release)
- [ ] Response streaming for long outputs
- [ ] Compact mode for reduced context
- [ ] Model-specific token limit warnings
- [ ] Form templates gallery
- [ ] Collaboration features (real-time sharing)

### v2.2 (Future)
- [ ] Database backend option (MongoDB, PostgreSQL)
- [ ] Cloud storage integration (AWS S3, Azure Blob)
- [ ] Advanced analytics and usage statistics
- [ ] Form submission API endpoint
- [ ] Mobile app version (React Native)

### v3.0 (Long-term)
- [ ] AI form field suggestions
- [ ] Automated form optimization
- [ ] Multi-language support
- [ ] Enterprise features (SSO, audit logs)
- [ ] Form builder API for third-party integrations

---

## Migration Guides

### From v1.5 to v2.0

**Breaking Changes**: None

**Upgrade Steps**:
1. Backup existing form (File → Export)
2. Download v2.0 release
3. Replace files (except localStorage is preserved)
4. Refresh browser (Ctrl+F5)
5. Test form functionality
6. Add API keys for desired providers in Settings

**New in v2.0**:
- Try the new AI Chat assistant (chat icon)
- Access multi-provider models in Settings
- Enable "Free Chat Mode" to ask general questions
- Monitor API usage in real-time

---

## Known Issues

### Current

**Issue**: Groq responses may be incomplete on very long answers
- **Workaround**: Reduce conversation history or disable "Unlimited Context"
- **Status**: Fixed in v2.0.1 (increased max_tokens to 32K)

**Issue**: localStorage quota errors after many saves
- **Workaround**: Clear old form versions (Storage → Manage Versions)
- **Status**: Investigating pagination solution

### Resolved in v2.0

- ✅ Gemini API model names incorrect
- ✅ API key not persisting when switching providers
- ✅ Form import throwing JSON parse error
- ✅ Response truncation issues

---

## Deprecations

### v1.0 Features (Still Supported)
- Direct single-model AI requests (deprecated in favor of multi-provider)
- Old export format (still supported but new format recommended)

### Planned Deprecations (v2.1+)
- localStorage storage (deprecating in favor of IndexedDB)
- Single-theme support (will require theme selection)
- Local AI model support without proxy (removing for security)

---

## Contributors

- **Main Developer**: [Your Name]
- **Contributors**: 
  - Bug fixes and improvements from community
  - API integration guidance from provider docs

---

## Support

For detailed version information, API documentation, and setup instructions:
- 📖 [README.md](README.md) - Main project documentation
- ✨ [FEATURES.md](FEATURES.md) - Feature overview
- 🔧 [SETUP.md](SETUP.md) - Installation and setup guide
- 💻 [API_GUIDE.md](API_GUIDE.md) - API integration details

---

## License

All releases under MIT License.

---

**Latest Update**: May 2, 2026 | **Version**: 2.0.0 | **Status**: Stable

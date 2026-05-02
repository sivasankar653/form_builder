# Enhanced Form Builder with AI Integration

A powerful, AI-assisted form builder application that enables users to create, customize, and manage forms with intelligent suggestions powered by multiple AI providers. Built with jQuery, Bootstrap, and PHP backend.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-Active-brightgreen.svg)
![Version](https://img.shields.io/badge/version-2.0-blue.svg)

## 🎯 Overview

The Enhanced Form Builder is a feature-rich web application that combines a visual form builder with AI-powered assistance. Users can drag-and-drop form elements, configure validation rules, set conditional logic, and leverage AI to generate forms from descriptions or get answers to questions about their forms.

### Key Differentiators

- **Multi-AI Provider Support**: Seamlessly switch between OpenAI, Anthropic, Google Gemini, and Groq
- **Intelligent Context Awareness**: AI understands your form structure and provides relevant suggestions
- **Real-time API Usage Tracking**: Monitor tokens and requests to prevent quota overages
- **Free Chat Mode**: Ask admin questions and get detailed responses without form-building restrictions
- **Drag-and-Drop Interface**: Intuitive visual form builder with live preview
- **Advanced Validation & Conditions**: Set complex validation rules and conditional field logic
- **Auto-Save & Version Control**: Never lose work with automatic saving and version history
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile devices

---

## 🚀 Features

### Form Building

- **30+ Element Types**:
  - Text inputs (text, email, number, date, tel, URL, password, search)
  - Textarea with configurable rows
  - Select dropdowns with custom options
  - Radio buttons and checkboxes
  - Headers, paragraphs, and dividers
  - File uploads
  - Color pickers
  - Rating inputs
  - Custom HTML sections

- **Form Organization**:
  - Create multiple sections within a single form
  - Reorder sections and elements via drag-and-drop
  - Rename sections for better organization
  - Conditional field visibility based on other field values
  - Field dependencies tracking

- **Validation & Rules**:
  - Custom regex pattern validation
  - Min/max length constraints
  - Email and URL validation presets
  - Required field marking
  - Custom validation messages
  - Conditional validation based on field values

- **Advanced Configuration**:
  - Custom CSS classes for styling
  - HTML attributes (placeholder, pattern, min, max, etc.)
  - Field naming conventions
  - Data type specification
  - Option management for select/radio/checkbox

### AI Assistant Features

#### Form Generator
- Generate entire forms from natural language descriptions
- AI understands context and creates appropriate field types
- Automatic validation rule suggestions
- Section organization recommendations

#### AI Chat Assistant
- **Smart Model Selection**: Choose from 15+ models across 4 AI providers
- **Provider-Specific Storage**: Each provider's API key stored separately
- **Auto-Provider Detection**: Automatically detect and switch providers based on selected model
- **Custom Models**: Support for custom endpoints and experimental models
- **Context Awareness**: AI maintains conversation history for coherent discussions
- **Session Usage Tracking**: Real-time monitoring of tokens and requests per minute
- **Rate Limit Warnings**: Visual indicators when approaching API quota limits
- **Free Chat Mode**: Toggle to ask general questions without form-building restrictions

#### Chat Features
- Real-time message streaming
- Conversation history management
- Token estimation before sending
- Usage statistics with color-coded bars
- Auto-retry on rate limit errors
- Typing indicators and loading states
- JSON-formatted responses for form actions

### Storage & Management

- **Auto-Save**: Automatic saving every 30 seconds
- **Version History**: Keep up to 20 previous versions of your form
- **Export/Import**: 
  - JSON export for data interchange
  - Form template export/import
  - HTML form export
  - QR code generation for form sharing
- **Local Storage**: All forms saved in browser localStorage
- **Clipboard**: Copy and paste form elements within the builder

### User Experience

- **Keyboard Shortcuts**:
  - `Ctrl+S`: Quick save
  - `Ctrl+Z`: Undo
  - `Ctrl+Y`: Redo
  - `Alt+S`: Save form dialog
  - `Alt+P`: Preview form
  - `Alt+J`: Show JSON
  - `Alt+D`: Duplicate element
  - `Delete`: Remove element
  - `F1`: Show shortcuts help

- **Live Preview**: See form changes in real-time
- **Dark/Light Theme**: Toggle between themes
- **Accessibility**: ARIA labels, keyboard navigation, screen reader support
- **Responsive UI**: Collapsible panels, adjustable layout
- **Context Menus**: Right-click actions for quick element management

---

## 🛠️ Technical Architecture

### Frontend Stack

- **jQuery 3.6.0**: DOM manipulation and event handling
- **Bootstrap 5.3.0**: UI components and responsive grid
- **Font Awesome 6.4.0**: Icon library
- **SweetAlert2**: Modal dialogs and notifications
- **jQuery UI**: Drag-and-drop functionality
- **Custom CSS**: 6 stylesheet modules for organization

### Backend Stack

- **PHP**: Server-side API proxy
- **cURL**: HTTP requests to AI providers
- **JSON**: Data interchange format

### AI Provider APIs

| Provider | Supported Models | Max Tokens | Documentation |
|----------|-----------------|-----------|----------------|
| **OpenAI** | gpt-4o, gpt-4o-mini, gpt-3.5-turbo, o1, o3-mini | 32,000 | https://platform.openai.com/docs |
| **Anthropic** | Claude 3.5 Sonnet, Claude 3 Haiku | 32,000 | https://docs.anthropic.com |
| **Google Gemini** | Gemini 1.5 Flash, Pro | 32,000 | https://ai.google.dev |
| **Groq** | llama-3.1-8b-instant, llama-3.3-70b-instruct | 32,000 | https://console.groq.com |
| **Custom** | User-defined | 32,000 | Configure any OpenAI-compatible endpoint |

### File Structure

```
form_builder - Copy/
├── index.html                 # Main application entry point (2000+ lines)
├── api/
│   └── ai-proxy.php          # AI provider proxy (handles CORS & API calls)
├── js/
│   ├── app.js                # Application initialization
│   ├── core.js               # Core state management & global variables
│   ├── elements.js           # Element creation & manipulation
│   ├── dragdrop.js           # Drag-and-drop functionality
│   ├── properties.js         # Element property editing
│   ├── storage.js            # Save/load, import/export, history
│   ├── alerts.js             # Toast notifications & dialogs
│   └── ui.js                 # UI management & AI integration (8095 lines)
└── css/
    ├── base.css              # Base styles & typography
    ├── components.css        # Reusable component styles
    ├── forms.css             # Form-specific styles
    ├── layout.css            # Layout & grid styles
    ├── responsive.css        # Responsive breakpoints
    └── themes.css            # Dark/light theme styles
```

### Module Breakdown

| Module | Purpose | Key Functions |
|--------|---------|----------------|
| **core.js** | State management | Global variables, cache initialization, debounce utilities |
| **elements.js** | Element operations | Create, update, delete, preview elements |
| **dragdrop.js** | Interaction | Initialize drag-drop, make sections droppable, enable sorting |
| **properties.js** | Configuration | Edit element properties, validation, conditions |
| **storage.js** | Persistence | Auto-save, version history, import/export, clipboard |
| **alerts.js** | Notifications | Toast messages, confirmations, error handling |
| **ui.js** | Interface & AI | 8095 lines covering chat, model selection, rate limiting, API integration |

---

## 📋 API Reference

### AI Proxy Endpoint (`/api/ai-proxy.php`)

**Request Format:**
```json
{
  "provider": "openai|anthropic|google|groq|custom",
  "apiKey": "your-api-key",
  "model": "model-name",
  "systemPrompt": "system instructions",
  "userPrompt": "user message",
  "conversationHistory": [
    {"role": "user", "content": "..."},
    {"role": "assistant", "content": "..."}
  ],
  "customEndpoint": "https://your-api-endpoint.com/v1/chat/completions",
  "maxTokens": 32000
}
```

**Response Format:**
```json
{
  "content": "AI response text",
  "finishReason": "stop|length|max_tokens",
  "tokensUsed": {
    "prompt": 250,
    "completion": 150,
    "total": 400
  }
}
```

### JavaScript API

#### AI Chat Functions

```javascript
// Send a chat message
sendChatMessage(message);

// Get AI configuration
getAIApiConfig();

// Detect provider from model name
detectProviderFromModel(modelName);

// Build chat system prompt
buildAdvancedChatPrompt();

// Update session usage tracking
updateSessionUsage(tokens, requests);

// Get model rate limits
getModelLimits(provider, model);
```

#### Form Management Functions

```javascript
// Create element at position
createElementInSectionAtPosition(type, elementType, sectionId, $insertBefore);

// Save form to localStorage
saveForm(formName);

// Load form from localStorage
loadForm(formName);

// Export form as JSON
exportFormJSON();

// Import form from JSON
importFormJSON(jsonData);

// Generate form preview
generateFormPreview();
```

#### History Management

```javascript
// Undo last action
undo();

// Redo action
redo();

// Save to undo history
saveToHistory();

// Save form version
saveFormVersion(versionName);

// Load form version
loadFormVersion(versionId);
```

---

## 🔧 Installation & Setup

### Prerequisites

- **Web Server**: Apache/Nginx with PHP 7.4+
- **PHP Extensions**: curl, json (typically pre-installed)
- **Modern Browser**: Chrome, Firefox, Safari, or Edge
- **Internet Connection**: For API calls to AI providers

### Installation Steps

1. **Clone/Download the Repository**
   ```bash
   git clone https://github.com/yourusername/form-builder.git
   cd form_builder
   ```

2. **Place in Web Server Root**
   ```bash
   # For XAMPP
   cp -r form_builder /path/to/xampp/htdocs/

   # For standard Apache
   cp -r form_builder /var/www/html/
   ```

3. **Set File Permissions**
   ```bash
   chmod 755 ./api
   chmod 644 ./api/ai-proxy.php
   ```

4. **Access the Application**
   ```
   http://localhost/form_builder/
   ```

### Quick Start

1. **Open the application** in your browser
2. **Add your first element** by dragging from the left panel to the form canvas
3. **Configure properties** using the right properties panel
4. **Enable AI Chat** by clicking the chat icon and entering an API key
5. **Save your form** using Ctrl+S or the Save button

---

## 🔑 API Key Configuration

### OpenAI

1. Get API key: https://platform.openai.com/api-keys
2. Recommended models:
   - `gpt-4o-mini`: Fast, cost-effective for most tasks
   - `gpt-4o`: Premium accuracy
   - `o1`: Best for complex reasoning

```javascript
// Storage key: formBuilder_aiApiKey_openai
localStorage.setItem('formBuilder_aiApiKey_openai', 'sk-...');
```

### Anthropic

1. Get API key: https://console.anthropic.com/
2. Recommended models:
   - `claude-3-5-sonnet-20241022`: Best overall performance
   - `claude-3-haiku-20240307`: Fast and economical

```javascript
// Storage key: formBuilder_aiApiKey_anthropic
localStorage.setItem('formBuilder_aiApiKey_anthropic', 'sk-ant-...');
```

### Google Gemini

1. Get API key: https://aistudio.google.com/app/apikey
2. Recommended models:
   - `gemini-1.5-flash-latest`: Fastest responses
   - `gemini-1.5-pro-latest`: Most capable

```javascript
// Storage key: formBuilder_aiApiKey_google
localStorage.setItem('formBuilder_aiApiKey_google', 'AIza...');
```

### Groq (Recommended for Speed & Price)

1. Get API key: https://console.groq.com/keys
2. Free tier: No usage limits on API calls!
3. Available models:
   - `llama-3.1-8b-instant`: Ultra-fast, free tier
   - `llama-3.3-70b-instruct`: More capable

```javascript
// Storage key: formBuilder_aiApiKey_groq
localStorage.setItem('formBuilder_aiApiKey_groq', 'gsk_...');
```

### Custom Endpoint

For OpenAI-compatible APIs (LM Studio, Ollama, etc.):

```javascript
// Enter custom endpoint: http://localhost:1234/v1/chat/completions
// Storage key: formBuilder_aiApiKey_custom
localStorage.setItem('formBuilder_aiApiKey_custom', 'sk-...');
```

---

## 📊 Usage Tracking & Rate Limits

### Session Usage Monitoring

The application tracks usage per minute automatically:

```javascript
// Usage structure
{
  tokens: 1250,        // Total tokens used this minute
  requests: 5,         // Total requests made this minute
  lastReset: 1234567890 // Timestamp of last reset
}
```

### Rate Limit Configuration

Each model has specific rate limits:

```javascript
{
  tpm: 60000,    // Tokens Per Minute
  rpm: 3,        // Requests Per Minute
  rpd: 200       // Requests Per Day
}
```

### Token Estimation

Before sending a request, the app estimates tokens:

```
Estimated input tokens = (characterCount / 4)
Estimated output tokens = max_tokens parameter
```

### Usage Warnings

- **Orange Alert**: Usage > 60% of limit
- **Red Alert**: Usage > 80% of limit
- **Auto-Retry**: Retries with reduced tokens if limit exceeded

---

## 🎨 Customization

### Theme Configuration

Edit `css/themes.css` to customize colors:

```css
:root {
  --primary-color: #0d6efd;
  --secondary-color: #6c757d;
  --success-color: #198754;
  --danger-color: #dc3545;
  --warning-color: #ffc107;
  --info-color: #0dcaf0;
}
```

### System Prompt Customization

Modify in `ui.js` line ~7230:

```javascript
function buildAdvancedChatPrompt() {
    // Customize the system prompt for AI responses
    return `Your custom instructions here...`;
}
```

### Form Element Types

Add new element types in `elements.js`:

```javascript
function getDefaultLabelByType(type) {
    const labels = {
        'custom-type': 'Custom Field',
        // Add your types here
    };
}
```

---

## 🐛 Troubleshooting

### Common Issues

#### "API key is required"
- **Cause**: No API key set for selected provider
- **Solution**: Go to Settings → Enter API key for your provider

#### "CORS error when calling API"
- **Cause**: Direct API call blocked by browser
- **Solution**: Ensure `ai-proxy.php` is accessible and API calls route through it

#### "Response truncated / incomplete"
- **Cause**: max_tokens set too low for response
- **Solution**: Increase max_tokens (default: 32000) or reduce context size

#### "Model not found"
- **Cause**: Invalid model name for selected provider
- **Solution**: Check model list in Settings, use exact name from provider docs

#### "Form not saving"
- **Cause**: localStorage disabled or quota exceeded
- **Solution**: Enable localStorage, clear old forms, check browser storage limits

#### "Slow responses"
- **Cause**: Large form context or slow API
- **Solution**: Disable "Unlimited Context" mode, use faster model, reduce conversation history

### Debug Mode

Check browser console for detailed logs:

```javascript
// Enable verbose logging
localStorage.setItem('formBuilder_debug', 'true');

// Check session usage
console.log(sessionUsage);

// View form state
console.log(formElements);
console.log(formSections);
```

---

## 🔐 Security Considerations

### API Key Protection

- **Stored Locally**: API keys stored in browser localStorage (not secure for production)
- **Never Shared**: Keys never exposed in network requests to third parties
- **CORS Proxy**: All API calls go through local PHP proxy
- **HTTPS Recommended**: Use HTTPS in production to protect keys in transit

### Best Practices

1. **Use API Key Restrictions**:
   - Restrict to specific IPs/domains if possible
   - Limit to specific endpoints/models
   - Set spending limits in provider dashboards

2. **Key Rotation**:
   - Rotate keys periodically
   - Use separate keys for development/production
   - Never commit keys to version control

3. **Input Validation**:
   - All user inputs validated before API calls
   - File uploads restricted to JSON format
   - Custom endpoints validated

4. **Error Handling**:
   - No sensitive data in error messages
   - Errors logged locally only
   - Failed requests don't expose API details

---

## 📈 Performance Optimization

### Token Management

```javascript
// Token estimation logic
const estimatedInputTokens = Math.ceil(content.length / 4);
const estimatedOutputTokens = maxTokens;
const totalEstimate = estimatedInputTokens + estimatedOutputTokens;
```

### Caching Strategies

- **jQuery Selectors**: Cached in `$cache` object
- **Model Data**: Cached in memory during session
- **API Responses**: Latest response cached for retry logic

### Lazy Loading

- Form preview rendered on-demand
- Properties panel loaded per element
- Chat messages rendered incrementally

---

## 🤝 Contributing

### Development Workflow

1. Fork the repository
2. Create feature branch: `git checkout -b feature/awesome-feature`
3. Make changes following code style
4. Test thoroughly
5. Commit: `git commit -m 'Add awesome feature'`
6. Push: `git push origin feature/awesome-feature`
7. Create Pull Request

### Code Style Guidelines

- **JavaScript**: Use camelCase for variables, PascalCase for classes
- **Comments**: Document complex logic, use JSDoc for functions
- **Indentation**: 4 spaces, no tabs
- **Line Length**: Keep under 100 characters where possible
- **Error Handling**: Try-catch for async operations, proper error messages

### Testing Checklist

- [ ] Works on Chrome, Firefox, Safari
- [ ] Responsive on mobile/tablet
- [ ] All keyboard shortcuts functional
- [ ] Auto-save works properly
- [ ] AI chat responds correctly
- [ ] No console errors
- [ ] Forms save/load correctly
- [ ] Validation rules work

---

## 📝 License

This project is licensed under the MIT License - see LICENSE file for details.

---

## 🙏 Acknowledgments

- **jQuery**: DOM manipulation and utilities
- **Bootstrap**: CSS framework and components
- **Font Awesome**: Icon library
- **AI Providers**: OpenAI, Anthropic, Google, Groq for APIs
- **Community**: Feedback and contributions

---

## 📞 Support & Contact

- **Issues**: GitHub Issues for bug reports
- **Discussions**: GitHub Discussions for questions
- **Email**: contact@yoursite.com

---

## 🗺️ Roadmap

### v2.1 (Planned)
- [ ] Response streaming for long outputs
- [ ] Compact mode for reduced context
- [ ] Model-specific token limit warnings
- [ ] Form templates gallery
- [ ] Collaboration features

### v2.2 (Future)
- [ ] Database backend option
- [ ] Cloud storage integration
- [ ] Advanced analytics
- [ ] API endpoint for form submission
- [ ] Mobile app version

### v3.0 (Long-term)
- [ ] AI form field suggestions
- [ ] Automated form optimization
- [ ] Multi-language support
- [ ] Enterprise features

---

## 📊 Statistics

- **Total Lines of Code**: ~15,000+
- **Main UI Module**: 8,095 lines
- **CSS Stylesheets**: 6 files
- **JavaScript Modules**: 7 files
- **Supported Providers**: 5 (OpenAI, Anthropic, Google, Groq, Custom)
- **Element Types**: 30+
- **Keyboard Shortcuts**: 10+

---

## 🎓 Resources

### Learning Resources

- [Form Builder Basics](docs/basics.md)
- [AI Integration Guide](docs/ai-guide.md)
- [API Reference](docs/api-reference.md)
- [Keyboard Shortcuts](docs/shortcuts.md)

### External Documentation

- [OpenAI API Docs](https://platform.openai.com/docs)
- [Anthropic API Docs](https://docs.anthropic.com)
- [Google Gemini Docs](https://ai.google.dev)
- [Groq API Docs](https://console.groq.com/docs)
- [Bootstrap Docs](https://getbootstrap.com/docs)
- [jQuery Docs](https://api.jquery.com)

---

## 📜 Version History

### v2.0 (Current)
- ✅ Multi-AI provider support
- ✅ Free chat mode
- ✅ Session usage tracking
- ✅ Provider-specific API key storage
- ✅ Advanced system prompts
- ✅ Real-time token estimation

### v1.5
- Form builder core features
- Basic AI integration
- Auto-save functionality
- Version history

### v1.0
- Initial release

---

## 💝 Support the Project

If you find this project helpful:

- ⭐ **Star** the repository
- 🐛 **Report** bugs and issues
- 💡 **Suggest** features
- 🤝 **Contribute** improvements
- 📢 **Share** with others

---

**Happy Form Building! 🎉**

*Last Updated: May 2, 2026*

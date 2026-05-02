# API Integration Guide

Complete guide for integrating with AI APIs and using the Form Builder API.

---

## AI Provider APIs

### OpenAI API Integration

#### Getting Started

1. **Create Account**: https://platform.openai.com/signup
2. **Generate API Key**: https://platform.openai.com/api-keys
3. **Set Usage Limits**: https://platform.openai.com/account/billing/limits

#### Configuration

```javascript
// Store API key
localStorage.setItem('formBuilder_aiApiKey_openai', 'sk-...');

// Available models in Form Builder:
const openaiModels = [
    'gpt-4o-mini',           // Fast, cost-effective
    'gpt-4o',                // Premium accuracy
    'gpt-4-turbo',           // Complex reasoning
    'gpt-3.5-turbo',         // Legacy, economical
    'o1',                    // Advanced reasoning
    'o3-mini',               // Experimental
    'chatgpt-4o-latest'      // Latest stable
];
```

#### Rate Limits

```javascript
{
    'gpt-4o-mini':     { tpm: 60000,  rpm: 3, rpd: 200 },
    'gpt-4o':          { tpm: 10000,  rpm: 3, rpd: 200 },
    'gpt-4-turbo':     { tpm: 10000,  rpm: 3, rpd: 200 },
    'gpt-3.5-turbo':   { tpm: 40000,  rpm: 3, rpd: 200 },
    'o1':              { tpm: 150000, rpm: 3, rpd: 200 },
    'o3-mini':         { tpm: 1000000, rpm: 150, rpd: 200 },
    'chatgpt-4o-latest': { tpm: 10000, rpm: 3, rpd: 200 }
}
```

#### API Endpoint Format

**OpenAI Endpoint**: `https://api.openai.com/v1/chat/completions`

**Request Format**:
```bash
curl https://api.openai.com/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-..." \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [
      {"role": "user", "content": "Hello!"}
    ],
    "temperature": 0.7,
    "max_tokens": 32000
  }'
```

#### Cost Estimation

```
GPT-4o Mini:
  - Input: $0.15 per 1M tokens
  - Output: $0.60 per 1M tokens

Example: 10 requests of 1000 input + 1000 output tokens
  - Input cost: (10 * 1000) / 1M * $0.15 = $0.0015
  - Output cost: (10 * 1000) / 1M * $0.60 = $0.006
  - Total: ~$0.008 per 10 requests
```

#### Troubleshooting

```javascript
// Issue: 401 Unauthorized
// Solution: Check API key is correct and not expired
console.log('API Key:', localStorage.getItem('formBuilder_aiApiKey_openai'));

// Issue: 429 Rate Limited
// Solution: Reduce token usage or increase interval between requests
// The form builder auto-retries with reduced tokens

// Issue: 500 Server Error
// Solution: Retry after 30 seconds
```

---

### Anthropic (Claude) API Integration

#### Getting Started

1. **Create Account**: https://console.anthropic.com/
2. **Generate API Key**: https://console.anthropic.com/api/keys
3. **Review Docs**: https://docs.anthropic.com

#### Configuration

```javascript
// Store API key
localStorage.setItem('formBuilder_aiApiKey_anthropic', 'sk-ant-...');

// Available models in Form Builder:
const anthropicModels = [
    'claude-3-5-sonnet-20241022',  // Best overall
    'claude-3-haiku-20240307'      // Fast, economical
];
```

#### Rate Limits

```javascript
{
    'claude-3-5-sonnet-20241022': { tpm: 40000, rpm: 5 },
    'claude-3-haiku-20240307':    { tpm: 100000, rpm: 5 }
}
```

#### API Endpoint Format

**Anthropic Endpoint**: `https://api.anthropic.com/v1/messages`

**Request Format**:
```bash
curl https://api.anthropic.com/v1/messages \
  -H "Content-Type: application/json" \
  -H "x-api-key: sk-ant-..." \
  -H "anthropic-version: 2023-06-01" \
  -d '{
    "model": "claude-3-5-sonnet-20241022",
    "max_tokens": 32000,
    "messages": [
      {"role": "user", "content": "Hello!"}
    ]
  }'
```

#### Cost Estimation

```
Claude 3.5 Sonnet:
  - Input: $3 per 1M tokens
  - Output: $15 per 1M tokens

Example: 10 requests of 1000 input + 500 output tokens
  - Input cost: (10 * 1000) / 1M * $3 = $0.03
  - Output cost: (10 * 500) / 1M * $15 = $0.075
  - Total: ~$0.105 per 10 requests
```

#### Troubleshooting

```javascript
// Issue: "Invalid API Key"
// Solution: Verify key format (should start with sk-ant-)
// Keys are available at: https://console.anthropic.com/api/keys

// Issue: "Overloaded" error
// Solution: Retry after 30 seconds (auto-handled by Form Builder)

// Issue: Missing anthropic-version header
// Solution: Ensure ai-proxy.php includes the header
```

---

### Google Gemini API Integration

#### Getting Started

1. **Get API Key**: https://aistudio.google.com/app/apikey
2. **Enable API**: Gemini API enabled by default
3. **No billing required** for free tier (with limits)

#### Configuration

```javascript
// Store API key
localStorage.setItem('formBuilder_aiApiKey_google', 'AIza...');

// Available models in Form Builder:
const googleModels = [
    'gemini-1.5-flash-latest',  // Fastest, best for forms
    'gemini-1.5-pro-latest'     // Most capable
];
```

#### Rate Limits

```javascript
{
    'gemini-1.5-flash-latest': { rpm: 15, rpd: 1500 },
    'gemini-1.5-pro-latest':   { rpm: 2, rpd: 50 }
}
```

#### API Endpoint Format

**Google Endpoint**: `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}`

**Request Format**:
```bash
curl "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=AIza..." \
  -H "Content-Type: application/json" \
  -d '{
    "contents": [{
      "parts": [{
        "text": "Hello!"
      }]
    }],
    "generationConfig": {
      "temperature": 0.7,
      "maxOutputTokens": 32000
    }
  }'
```

#### Cost & Limits

```
Free Tier:
  - 15 requests per minute
  - 1500 requests per day
  - No cost!

Paid Tier:
  - $0.075 per 1M input tokens
  - $0.30 per 1M output tokens
```

#### Troubleshooting

```javascript
// Issue: 400 Bad Request
// Solution: Check model name format (should be "gemini-1.5-flash-latest")
// Form Builder automatically appends "-latest" suffix

// Issue: "Quota exceeded"
// Solution: Wait for quota reset (usually 1 minute)
// Form Builder auto-tracks and warns about limits

// Issue: "API key invalid"
// Solution: Get free key from https://aistudio.google.com/app/apikey
```

---

### Groq API Integration (Recommended for Free Users!)

#### Getting Started

1. **Create Account**: https://console.groq.com/keys
2. **Generate API Key**: Free! No credit card needed
3. **Zero Cost**: Groq provides free API for inference

#### Configuration

```javascript
// Store API key
localStorage.setItem('formBuilder_aiApiKey_groq', 'gsk_...');

// Available models in Form Builder:
const groqModels = [
    'llama-3.1-8b-instant',    // Ultra-fast, free, recommended
    'llama-3.3-70b-instruct'   // More capable, still free
];
```

#### Rate Limits

```javascript
{
    'llama-3.1-8b-instant':  { tpm: 30000, rpm: 6000 },
    'llama-3.3-70b-instruct': { tpm: 20000, rpm: 5000 }
}
```

#### API Endpoint Format

**Groq Endpoint**: `https://api.groq.com/openai/v1/chat/completions`

**Request Format**:
```bash
curl https://api.groq.com/openai/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer gsk_..." \
  -d '{
    "model": "llama-3.1-8b-instant",
    "messages": [
      {"role": "user", "content": "Hello!"}
    ],
    "temperature": 0.7,
    "max_tokens": 32000
  }'
```

#### Cost & Performance

```
Cost: FREE! 🎉
  - No credit card required
  - No usage limits
  - No billing setup

Performance: Ultra-fast!
  - Typical response time: 1-3 seconds
  - Often faster than paid APIs
  - Great for real-time applications
```

#### Why Groq is Recommended for Form Builder

1. **Free**: No API costs at all
2. **Fast**: Often faster responses than paid alternatives
3. **Generous Limits**: 30K TPM for llama-3.1-8b-instant
4. **Reliable**: Stable uptime and consistent performance
5. **Quality**: Good responses for form-building tasks

#### Troubleshooting

```javascript
// Issue: "Invalid authentication credentials"
// Solution: Get free key from https://console.groq.com/keys
// Format should be "gsk_..."

// Issue: "Overloaded" error (rare)
// Solution: Groq is processing too many requests
// Form Builder auto-retries with exponential backoff

// Issue: Responses incomplete/truncated
// Solution: Ensure max_tokens is high enough (32000)
// Check that unlimited context is enabled in settings
```

---

### Custom Endpoint Integration

#### OpenAI-Compatible APIs

Support for any OpenAI-compatible endpoint:

```javascript
// Examples of compatible services:
// - LM Studio (local)
// - Ollama (local)
// - HuggingFace Inference API
// - Self-hosted vLLM
// - Azure OpenAI
```

#### Configuration

```javascript
// Custom endpoint example
const customConfig = {
    provider: 'custom',
    customEndpoint: 'http://localhost:1234/v1/chat/completions',
    apiKey: 'your-key-if-required',
    model: 'your-custom-model',
    maxTokens: 32000
};

// Store in Form Builder
localStorage.setItem('formBuilder_aiApiKey_custom', 'your-key-if-required');
```

#### Local Setup Examples

**LM Studio**:
```bash
# 1. Download: https://lmstudio.ai/
# 2. Load a model from HuggingFace
# 3. Start local server (port 1234)
# 4. Use endpoint: http://localhost:1234/v1/chat/completions
```

**Ollama**:
```bash
# 1. Install: https://ollama.ai/
# 2. Download model: ollama pull mistral
# 3. Start server: ollama serve
# 4. Use endpoint: http://localhost:11434/api/chat
# Note: Needs wrapper for OpenAI compatibility
```

---

## Form Builder JavaScript API

### AI Chat Functions

#### sendChatMessage(message)

Send a message to the AI chat assistant.

```javascript
// Usage
sendChatMessage("Create a form with name and email fields");

// Example in console
await sendChatMessage("What validation rules are recommended for phone numbers?");
```

#### getAIApiConfig()

Get current AI API configuration.

```javascript
// Usage
const config = getAIApiConfig();

console.log(config);
// Returns:
// {
//   provider: 'openai',
//   apiKey: 'sk-...',
//   model: 'gpt-4o-mini',
//   customEndpoint: '',
//   maxTokens: 32000
// }
```

#### detectProviderFromModel(modelName)

Detect AI provider from model name.

```javascript
// Usage
detectProviderFromModel('gpt-4o-mini');        // 'openai'
detectProviderFromModel('claude-3-sonnet');    // 'anthropic'
detectProviderFromModel('gemini-1.5-pro');    // 'google'
detectProviderFromModel('llama-3.1-8b');      // 'groq'
```

#### updateSessionUsage(tokens, requests)

Update session usage tracking.

```javascript
// Usage
updateSessionUsage(1250, 1);  // 1250 tokens, 1 request

// Check usage
console.log(sessionUsage);
// { tokens: 1250, requests: 1, lastReset: 1234567890 }
```

#### getModelLimits(provider, model)

Get rate limits for a specific model.

```javascript
// Usage
getModelLimits('openai', 'gpt-4o-mini');
// Returns: { tpm: 60000, rpm: 3, rpd: 200 }

getModelLimits('groq', 'llama-3.1-8b-instant');
// Returns: { tpm: 30000, rpm: 6000 }
```

#### buildAdvancedChatPrompt()

Build system prompt for AI chat.

```javascript
// Usage
const systemPrompt = buildAdvancedChatPrompt();

// Returns system prompt with:
// - Form context
// - Instruction format
// - Available actions
// - Response format guidelines
```

### Form Management Functions

#### createElementInSectionAtPosition(type, elementType, sectionId, $insertBefore)

Create a new form element.

```javascript
// Usage - Create text input
createElementInSectionAtPosition('input', 'text', 1, null);

// Create email field
createElementInSectionAtPosition('input', 'email', 1, null);

// Create select dropdown
createElementInSectionAtPosition('select', null, 1, null);

// Create in specific section (sectionId = 2)
createElementInSectionAtPosition('textarea', null, 2, null);
```

#### saveForm(formName)

Save current form to localStorage.

```javascript
// Usage
saveForm('Contact Form');
saveForm('Newsletter Signup');

// Saves with key: formBuilder_form_{timestamp}
```

#### loadForm(formName)

Load a previously saved form.

```javascript
// Usage
loadForm('Contact Form');

// Loads form state and refreshes UI
```

#### exportFormJSON()

Export current form as JSON.

```javascript
// Usage
const jsonExport = exportFormJSON();

console.log(jsonExport);
// Returns: { formElements, formSections, elementCounter, sectionCounter }

// Save to file
const blob = new Blob([JSON.stringify(jsonExport)], { type: 'application/json' });
const url = URL.createObjectURL(blob);
// Download URL
```

#### importFormJSON(jsonData)

Import a form from JSON.

```javascript
// Usage
const jsonData = '{"formElements": {...}, "formSections": {...}}';
importFormJSON(jsonData);

// Or from file
const file = document.getElementById('import-file').files[0];
const reader = new FileReader();
reader.onload = function(e) {
    const data = JSON.parse(e.target.result);
    importFormJSON(data);
};
reader.readAsText(file);
```

#### generateFormPreview()

Generate HTML preview of current form.

```javascript
// Usage
const preview = generateFormPreview();

// Returns HTML string of form
// Display in modal or new window
```

### History Management Functions

#### undo()

Undo the last action.

```javascript
// Usage
undo();

// Also available via:
// - Ctrl+Z keyboard shortcut
// - Undo button in toolbar
```

#### redo()

Redo the last undone action.

```javascript
// Usage
redo();

// Also available via:
// - Ctrl+Y keyboard shortcut
// - Redo button in toolbar
```

#### saveToHistory()

Save current state to undo history.

```javascript
// Automatically called when:
// - Creating/deleting elements
// - Modifying properties
// - Reordering elements

// Manual call (if needed):
saveToHistory();
```

#### saveFormVersion(versionName)

Save current form as version.

```javascript
// Usage
saveFormVersion('Before redesign');
saveFormVersion('v1.0 - Initial');

// Saved with metadata (timestamp, name)
```

#### loadFormVersion(versionId)

Load a previously saved version.

```javascript
// Usage
loadFormVersion('v1.0 - Initial');

// Restores complete form state
```

---

## Web API Proxy Endpoint

### Endpoint: `/api/ai-proxy.php`

The PHP proxy handles all AI API requests to avoid CORS issues.

#### Request Format

```javascript
// JavaScript fetch example
const response = await fetch('api/ai-proxy.php', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        provider: 'openai',
        apiKey: 'sk-...',
        model: 'gpt-4o-mini',
        systemPrompt: 'You are a helpful assistant...',
        userPrompt: 'Create a contact form',
        conversationHistory: [
            { role: 'user', content: 'Hello' },
            { role: 'assistant', content: 'Hi there!' }
        ],
        customEndpoint: '',
        maxTokens: 32000
    })
});

const data = await response.json();
```

#### Request Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `provider` | string | Yes | AI provider: 'openai', 'anthropic', 'google', 'groq', 'custom' |
| `apiKey` | string | Yes | API key for the provider |
| `model` | string | Yes | Model name (e.g., 'gpt-4o-mini') |
| `systemPrompt` | string | Yes | System/instruction prompt |
| `userPrompt` | string | Yes | User message (single mode) |
| `conversationHistory` | array | No | Chat history for context |
| `customEndpoint` | string | No | Custom endpoint URL (required if provider='custom') |
| `maxTokens` | number | No | Max tokens in response (default: 16000) |

#### Response Format

```json
{
    "content": "Response text from AI",
    "finishReason": "stop|length|max_tokens",
    "tokensUsed": {
        "prompt": 250,
        "completion": 150,
        "total": 400
    }
}
```

#### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `content` | string | The AI's response text |
| `finishReason` | string | Why response ended (stop = complete, length = hit limit) |
| `tokensUsed` | object | Token usage breakdown |
| `tokensUsed.prompt` | number | Input tokens used |
| `tokensUsed.completion` | number | Output tokens used |
| `tokensUsed.total` | number | Total tokens used |

#### Error Response

```json
{
    "error": {
        "message": "Error description",
        "code": 400,
        "details": "Additional details if available"
    }
}
```

#### Example Usage in Code

```javascript
// Form generating request
async function generateFormFromDescription(description) {
    const systemPrompt = "You are a form builder assistant...";
    
    const response = await fetch('api/ai-proxy.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            provider: 'groq',
            apiKey: localStorage.getItem('formBuilder_aiApiKey_groq'),
            model: 'llama-3.1-8b-instant',
            systemPrompt: systemPrompt,
            userPrompt: description,
            maxTokens: 32000
        })
    });
    
    const data = await response.json();
    
    if (data.error) {
        console.error('API Error:', data.error.message);
        return null;
    }
    
    console.log('Tokens used:', data.tokensUsed.total);
    return data.content;
}

// Chat request
async function chatWithAI(message, history) {
    const response = await fetch('api/ai-proxy.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            provider: 'openai',
            apiKey: localStorage.getItem('formBuilder_aiApiKey_openai'),
            model: 'gpt-4o-mini',
            systemPrompt: buildAdvancedChatPrompt(),
            userPrompt: message,
            conversationHistory: history,
            maxTokens: 32000
        })
    });
    
    return await response.json();
}
```

---

## Rate Limiting & Token Management

### Token Estimation

The Form Builder estimates tokens before sending:

```javascript
// Estimation formula
const estimatedInputTokens = Math.ceil(content.length / 4);
const estimatedOutputTokens = maxTokens;
const totalEstimate = estimatedInputTokens + estimatedOutputTokens;

// Example
const systemPrompt = "You are helpful...";  // ~25 tokens
const userMessage = "Create a form";         // ~5 tokens
const maxTokens = 32000;

const estimate = estimatedInputTokens + estimatedOutputTokens;
// ~30 + 32000 = ~32030 total
```

### Rate Limit Warnings

```javascript
// Warnings trigger at these thresholds
if (sessionUsage.tokens > modelLimit.tpm * 0.6) {
    console.warn('⚠️ Orange alert: 60% of TPM limit');
}

if (sessionUsage.tokens > modelLimit.tpm * 0.8) {
    console.warn('🔴 Red alert: 80% of TPM limit');
}

if (sessionUsage.requests > modelLimit.rpm * 0.8) {
    console.warn('Approaching request rate limit');
}
```

### Auto-Retry Logic

```javascript
// When hitting rate limits, Form Builder:
// 1. Reduces max_tokens by 50%
// 2. Waits 1-2 seconds
// 3. Retries request
// 4. Shows user warning message

// Max retries: 3
// Backoff: Exponential (1s, 2s, 4s)
```

---

## Best Practices

### 1. Efficient Token Usage

```javascript
// ❌ Bad: Large context, many messages
const history = getAllPreviousMessages();  // 1000+ messages!

// ✅ Good: Recent context only
const history = chatHistory.slice(-10);   // Last 10 messages
```

### 2. Error Handling

```javascript
// ✅ Proper error handling
try {
    const response = await fetch('api/ai-proxy.php', {
        // ... config
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.error) {
        console.error('API Error:', data.error.message);
        showUserError(data.error.message);
        return;
    }
    
    processResponse(data);
} catch (error) {
    console.error('Request failed:', error);
    showUserError('Failed to connect to AI service');
}
```

### 3. Rate Limit Compliance

```javascript
// ✅ Check limits before sending
function canSendRequest(provider, model) {
    const limits = getModelLimits(provider, model);
    
    if (sessionUsage.tokens >= limits.tpm) {
        showWarning('Token limit reached, please wait 1 minute');
        return false;
    }
    
    if (sessionUsage.requests >= limits.rpm) {
        showWarning('Request limit reached, please wait 1 minute');
        return false;
    }
    
    return true;
}

// Use before sending
if (canSendRequest('openai', 'gpt-4o-mini')) {
    sendRequest();
}
```

### 4. Model Selection

```javascript
// ✅ Choose right model for task
const taskConfigs = {
    'form_generation': {
        provider: 'groq',
        model: 'llama-3.1-8b-instant',
        reason: 'Fast and free'
    },
    'complex_reasoning': {
        provider: 'openai',
        model: 'gpt-4o',
        reason: 'Best reasoning capability'
    },
    'general_questions': {
        provider: 'groq',
        model: 'llama-3.1-8b-instant',
        reason: 'Fast and free'
    },
    'budget_conscious': {
        provider: 'groq',
        model: 'llama-3.1-8b-instant',
        reason: 'No cost at all'
    }
};
```

### 5. Logging & Debugging

```javascript
// Enable detailed logging
localStorage.setItem('formBuilder_debug', 'true');

// In console
console.log('Current config:', getAIApiConfig());
console.log('Session usage:', sessionUsage);
console.log('Form state:', formElements);

// Check API responses
// Open DevTools Network tab → filter for ai-proxy.php
// Click request → Response tab to see API response
```

---

## Rate Limit Reference

### OpenAI Models

| Model | TPM | RPM | RPD | Notes |
|-------|-----|-----|-----|-------|
| gpt-4o-mini | 60K | 3 | 200 | Fastest, cheapest |
| gpt-4o | 10K | 3 | 200 | Premium |
| gpt-4-turbo | 10K | 3 | 200 | Legacy |
| gpt-3.5-turbo | 40K | 3 | 200 | Old model |
| o1 | 150K | 3 | 200 | Advanced reasoning |
| o3-mini | 1M | 150 | 200 | Experimental |

### Anthropic Models

| Model | TPM | RPM | Notes |
|-------|-----|-----|-------|
| claude-3-5-sonnet | 40K | 5 | Best overall |
| claude-3-haiku | 100K | 5 | Fast, economical |

### Google Gemini

| Model | RPM | RPD | Notes |
|-------|-----|-----|-------|
| gemini-1.5-flash | 15 | 1500 | Fastest |
| gemini-1.5-pro | 2 | 50 | Most capable |

### Groq (Free!)

| Model | TPM | RPM | Notes |
|-------|-----|-----|-------|
| llama-3.1-8b-instant | 30K | 6000 | Recommended |
| llama-3.3-70b-instruct | 20K | 5000 | More capable |

---

## Monitoring & Analytics

### Usage Tracking

```javascript
// Form Builder tracks per minute:
{
    tokens: 5250,           // Total tokens this minute
    requests: 4,            // Total requests this minute
    lastReset: 1234567890   // Unix timestamp
}

// Resets every 60 seconds automatically
```

### Performance Metrics

```javascript
// Response time tracking
const startTime = Date.now();
const response = await fetch('api/ai-proxy.php', { /* ... */ });
const duration = Date.now() - startTime;

console.log(`Response time: ${duration}ms`);

// Average response times by provider:
// - Groq: 1-3 seconds (fastest)
// - Gemini: 2-5 seconds
// - OpenAI: 3-7 seconds
// - Anthropic: 4-8 seconds
```

---

**Happy API Integration! 🚀**

*Last Updated: May 2, 2026*

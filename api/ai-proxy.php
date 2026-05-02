<?php
/**
 * AI API Proxy
 * Handles API calls to AI providers to avoid CORS issues
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => ['message' => 'Method not allowed']]);
    exit();
}

// Get request body
$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'Invalid JSON input']]);
    exit();
}

// Required fields
$provider = $data['provider'] ?? '';
$apiKey = $data['apiKey'] ?? '';
$model = $data['model'] ?? '';
$systemPrompt = $data['systemPrompt'] ?? '';
$userPrompt = $data['userPrompt'] ?? '';
$conversationHistory = $data['conversationHistory'] ?? null;
$customEndpoint = $data['customEndpoint'] ?? '';
$maxTokens = $data['maxTokens'] ?? 16000;

if (empty($apiKey)) {
    http_response_code(400);
    echo json_encode(['error' => ['message' => 'API key is required']]);
    exit();
}

// Build messages array
$messages = [];
if ($conversationHistory && is_array($conversationHistory)) {
    // Use conversation history (for chat mode)
    $messages = [
        ['role' => 'system', 'content' => $systemPrompt]
    ];
    foreach ($conversationHistory as $msg) {
        $messages[] = $msg;
    }
} else {
    // Single prompt mode (for form generator)
    $messages = [
        ['role' => 'system', 'content' => $systemPrompt],
        ['role' => 'user', 'content' => $userPrompt]
    ];
}

// Build request based on provider
$endpoint = '';
$headers = [];
$body = [];

switch ($provider) {
    case 'openai':
        $endpoint = 'https://api.openai.com/v1/chat/completions';
        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ];
        $body = [
            'model' => $model ?: 'gpt-4o-mini',
            'messages' => $messages,
            'temperature' => 0.7,
            'max_tokens' => $maxTokens
        ];
        break;

    case 'anthropic':
        $endpoint = 'https://api.anthropic.com/v1/messages';
        $headers = [
            'Content-Type: application/json',
            'x-api-key: ' . $apiKey,
            'anthropic-version: 2023-06-01'
        ];
        // Extract system prompt and user messages for Anthropic
        $systemContent = '';
        $userMessages = [];
        foreach ($messages as $msg) {
            if ($msg['role'] === 'system') {
                $systemContent = $msg['content'];
            } else {
                $userMessages[] = $msg;
            }
        }
        $body = [
            'model' => $model ?: 'claude-3-5-sonnet-20241022',
            'max_tokens' => $maxTokens,
            'system' => $systemContent,
            'messages' => $userMessages
        ];
        break;

    case 'google':
        $endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' . ($model ?: 'gemini-1.5-flash-latest') . ':generateContent?key=' . $apiKey;
        $headers = [
            'Content-Type: application/json'
        ];
        // Combine all messages into single prompt for Google
        $combinedPrompt = '';
        foreach ($messages as $msg) {
            $combinedPrompt .= $msg['role'] . ': ' . $msg['content'] . "\n\n";
        }
        $body = [
            'contents' => [
                [
                    'parts' => [
                        ['text' => $combinedPrompt]
                    ]
                ]
            ],
            'generationConfig' => [
                'temperature' => 0.7,
                'maxOutputTokens' => $maxTokens
            ]
        ];
        break;

    case 'groq':
        $endpoint = 'https://api.groq.com/openai/v1/chat/completions';
        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ];
        $body = [
            'model' => $model ?: 'llama-3.1-8b-instant',
            'messages' => $messages,
            'temperature' => 0.7,
            'max_tokens' => $maxTokens
        ];
        break;

    case 'custom':
        if (empty($customEndpoint)) {
            http_response_code(400);
            echo json_encode(['error' => ['message' => 'Custom endpoint URL is required']]);
            exit();
        }
        $endpoint = $customEndpoint;
        $headers = [
            'Content-Type: application/json',
            'Authorization: Bearer ' . $apiKey
        ];
        $body = [
            'model' => $model ?: 'custom',
            'messages' => $messages,
            'temperature' => 0.7,
            'max_tokens' => $maxTokens
        ];
        break;

    default:
        http_response_code(400);
        echo json_encode(['error' => ['message' => 'Unknown provider: ' . $provider]]);
        exit();
}

// Make the API request using cURL
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $endpoint,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($body),
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_TIMEOUT => 60,
    CURLOPT_SSL_VERIFYPEER => true
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);
curl_close($ch);

if ($error) {
    http_response_code(500);
    echo json_encode(['error' => ['message' => 'cURL error: ' . $error]]);
    exit();
}

// Return the response with the same HTTP code
http_response_code($httpCode);
echo $response;

# Quick Start Guide

Get started with the Enhanced Form Builder in 5 minutes!

---

## ⚡ Super Quick Start (2 minutes)

### 1. Open Application
```
http://localhost/form_builder/
```

### 2. Create Your First Form
- Drag **"Text Input"** from left panel to form canvas
- Drag **"Email Input"** from left panel to form canvas
- Drag **"Textarea"** from left panel to form canvas

### 3. Save Your Form
- Press **Ctrl+S** or click **Save** button
- Your form is automatically saved!

### 4. Try AI Chat (Optional)
- Click the **💬 Chat** icon (bottom right)
- Type: *"Add a phone number field with validation"*
- Watch AI modify your form!

---

## 🎯 Step-by-Step Setup

### Step 1: Access the Application (30 seconds)

**If using XAMPP:**
```
http://localhost/form_builder/
```

**If using live server:**
```
http://127.0.0.1:5500/form_builder/
```

**If using hosting:**
```
https://yourdomain.com/form_builder/
```

### Step 2: Create Your First Element (1 minute)

1. **Expand "Form Elements"** panel on the left
2. **Drag "Text Input"** to the white form canvas area
3. **Edit the element** (right panel shows properties):
   - Change label: "Name" → your desired label
   - Enable "Required" if needed
   - Add placeholder text
4. **Save** your element (Auto-saves)

### Step 3: Add More Elements (1 minute)

Repeat Step 2 for:
- Email field (drag "Email Input")
- Message field (drag "Textarea")
- Submit button (drag "Button")

### Step 4: Configure Validation (1 minute)

For the **Email field**:
1. Click the email field in the form
2. Scroll down in right panel to **"Validation"**
3. It's already pre-configured for email!

### Step 5: Save & Export (1 minute)

**Save your work:**
```
Press Ctrl+S
→ Form auto-saves to browser storage
```

**Export as JSON (backup):**
```
Click "Export" button
→ Save the JSON file
→ Keep as backup
```

---

## 🤖 Using AI Assistant

### Enable AI Chat

1. Click **💬 Chat** icon in bottom-right
2. Go to **Settings** (gear icon)
3. Select a provider:
   - **Groq** (Recommended - Free!)
   - OpenAI (Requires API key)
   - Google Gemini (Free tier available)
   - Anthropic (Requires API key)

### Get Free API Key

**Groq (Recommended - No cost):**
```
1. Visit: https://console.groq.com/keys
2. Click "Create API Key"
3. Copy the key
4. Paste in Form Builder Settings
5. Done! No billing needed!
```

**Google Gemini (Free tier):**
```
1. Visit: https://aistudio.google.com/app/apikey
2. Click "Get API Key"
3. Create new API key
4. Copy the key
5. Paste in Form Builder Settings
```

### Chat Examples

**Ask AI to create form fields:**
```
"Add a phone number field with 10-digit validation"
"Create a date range picker (start and end dates)"
"Add a rating field with 5 stars"
```

**Ask general questions (enable Free Chat Mode):**
```
"What are best practices for form validation?"
"How do I improve form UX?"
"What fields should a signup form have?"
```

**Answer your question:**
```
"How much is my API quota used?"
"What are the rate limits?"
"How much does this API cost?"
```

---

## ⌨️ Keyboard Shortcuts

### Most Important

| Shortcut | Action |
|----------|--------|
| `Ctrl+S` | Save form |
| `Ctrl+Z` | Undo |
| `Ctrl+Y` | Redo |
| `Delete` | Delete selected element |

### Other Useful

| Shortcut | Action |
|----------|--------|
| `Alt+P` | Preview form |
| `Alt+J` | Show JSON |
| `Alt+S` | Save form as... |
| `Alt+D` | Duplicate element |
| `Alt+C` | Copy element |
| `Alt+V` | Paste element |
| `F1` | Show all shortcuts |
| `Esc` | Close dialogs |

---

## 📊 Common Workflows

### Workflow 1: Simple Contact Form (3 minutes)

```
1. Drag "Text Input" → Set label to "Name"
2. Drag "Email Input" → Already validated
3. Drag "Textarea" → Set label to "Message"
4. Drag "Button" → Set label to "Submit"
5. Ctrl+S → Save!
```

### Workflow 2: Newsletter Signup (2 minutes)

```
1. Drag "Email Input" → Set label to "Email Address"
   - Right panel → Mark as "Required"
2. Drag "Checkbox" → Set label to "I agree to terms"
   - Edit options → Set to ["Agree"]
3. Drag "Button" → Set label to "Subscribe"
4. Ctrl+S → Save!
```

### Workflow 3: Survey Form (5 minutes)

```
1. Drag "Header" → Set text to "Customer Feedback Survey"
2. Drag "Radio Button" → Set label to "How satisfied are you?"
   - Options: Unsatisfied, Neutral, Satisfied, Very Satisfied
3. Drag "Textarea" → Set label to "Additional comments"
4. Drag "Select Dropdown" → Set label to "How did you hear about us?"
   - Options: Google, Facebook, Friend, Other
5. Drag "Button" → Set label to "Submit"
6. Ctrl+S → Save!
```

### Workflow 4: AI-Generated Form (1 minute)

```
1. Click 💬 Chat icon
2. Type: "Create a contact form with name, email, phone, and subject fields"
3. AI creates the form!
4. Edit as needed
5. Ctrl+S → Save!
```

---

## 🎨 Customization Guide

### Change Field Label

1. **Click** the field in form
2. **Right panel** → Find "Label"
3. **Edit** the text
4. **Done!** (Auto-saves)

### Make Field Required

1. **Click** the field
2. **Right panel** → Check "Required"
3. **Done!**

### Add Placeholder Text

1. **Click** the field
2. **Right panel** → Find "Placeholder"
3. **Type** example text
4. **Done!**

### Set Validation Rule

1. **Click** the field
2. **Right panel** → Scroll to "Validation"
3. **Check** "Enable Validation"
4. **Choose** pattern:
   - Email (auto for email fields)
   - URL
   - Phone
   - Custom pattern
5. **Enter** error message
6. **Done!**

### Show/Hide Field Conditionally

1. **Click** the field to hide
2. **Right panel** → Scroll to "Conditions"
3. **Check** "Enable Conditions"
4. **Set** condition:
   - "If field X equals Y"
   - "If field X contains Z"
5. **Done!**

---

## 🐛 Troubleshooting

### Form Not Saving?

```
Solution:
1. Check browser console (F12)
2. Ensure localStorage is enabled
3. Clear cache: Ctrl+Shift+Delete
4. Try different browser
5. Export form as backup (button on toolbar)
```

### AI Chat Not Working?

```
Solution:
1. Check API key is correct
2. Try different AI provider (switch to Groq - free!)
3. Check internet connection
4. Check browser console (F12) for errors
5. Verify API key has no extra spaces
```

### Form Not Displaying Correctly?

```
Solution:
1. Refresh page: Ctrl+F5
2. Clear browser cache
3. Try different browser
4. Check element properties
5. Use Preview mode (Alt+P)
```

### Slow Performance?

```
Solution:
1. Disable "Unlimited Context" in settings
2. Clear old form versions
3. Close extra browser tabs
4. Export form, clear browser storage, import form
5. Switch to lighter AI model (Groq llama-3.1)
```

---

## 💡 Pro Tips

### Tip 1: Use Auto-Save
- Forms auto-save every 30 seconds
- Your work is safe even if browser crashes!

### Tip 2: Keep Backups
- Export form as JSON regularly
- Save to cloud storage
- Share with team members

### Tip 3: Test Before Deployment
- Use Preview mode (Alt+P)
- Test on mobile device
- Check validation works
- Test conditional logic

### Tip 4: Use Free AI
- Use **Groq** for free AI assistance
- No credit card required!
- Same or better quality than paid
- Ultra-fast responses

### Tip 5: Monitor API Usage
- Check usage stats in Settings
- Enable "Free Chat Mode" to ask questions
- Use token estimation feature
- Avoid long conversations with paid APIs

### Tip 6: Organize with Sections
- Use multiple sections for long forms
- Give sections meaningful names
- Makes form easier to navigate
- Better for mobile users

### Tip 7: Use Keyboard Shortcuts
- Learn key shortcuts
- Save time (Ctrl+Z instead of click)
- More efficient workflow

---

## 🚀 Next Steps

### After Creating Your First Form

1. ✅ **Export form** (backup)
   - Click "Export" → Save JSON file

2. ✅ **Test on mobile** (responsive)
   - Use browser DevTools (F12)
   - Toggle device toolbar

3. ✅ **Try AI features** (optional)
   - Get Groq free API key
   - Ask AI to improve form

4. ✅ **Learn advanced features** (optional)
   - Read [FEATURES.md](FEATURES.md)
   - Learn conditional logic
   - Explore validation rules

5. ✅ **Deploy form** (when ready)
   - Export as HTML
   - Share JSON with team
   - Or keep in browser

---

## 📚 Learning Resources

### Quick References
- **Shortcuts**: Press `F1` in app
- **Help**: Hover over icons for tooltips
- **Docs**: See README.md, FEATURES.md

### Video Tutorials (Recommended)
- Creating first form (2 min)
- Using AI chat (3 min)
- Advanced validation (5 min)
- Conditional logic (5 min)

### Community Help
- GitHub Issues: Report bugs
- GitHub Discussions: Ask questions
- Email: contact@example.com

---

## ✅ Checklist: First Hour

- [ ] Created first form with 3+ fields
- [ ] Saved form (Ctrl+S)
- [ ] Exported form as JSON
- [ ] Tested form preview (Alt+P)
- [ ] (Optional) Got Groq API key
- [ ] (Optional) Used AI chat
- [ ] Read FEATURES.md for more ideas
- [ ] Learned 5+ keyboard shortcuts

---

## 🎓 Progressive Learning Path

### Beginner (Today)
- [ ] Basic form creation
- [ ] Adding elements
- [ ] Saving forms
- [ ] Simple editing

### Intermediate (Tomorrow)
- [ ] Add validation rules
- [ ] Use multiple sections
- [ ] Conditional field logic
- [ ] Use AI chat

### Advanced (This Week)
- [ ] Export/import forms
- [ ] Create form templates
- [ ] Version history
- [ ] API integration

### Expert (This Month)
- [ ] Multi-provider AI switching
- [ ] Rate limit optimization
- [ ] Custom endpoints
- [ ] Form analytics

---

## 🎯 Common Questions

**Q: Is my form saved?**
A: Yes! Auto-saves every 30 seconds. Also backup by exporting.

**Q: Can I use AI for free?**
A: Yes! Use Groq - completely free with no limits!

**Q: What if my browser crashes?**
A: Your form is saved in localStorage. Open app again!

**Q: Can I share my form?**
A: Export as JSON and share with others. They can import it!

**Q: What's the limit on form size?**
A: Browser localStorage limit is ~5MB. Most forms fit easily.

**Q: Can I use this on production?**
A: Yes! Run on XAMPP, Docker, or any PHP server.

**Q: How do I backup my forms?**
A: Export as JSON. Store multiple copies!

---

## 📞 Support

- 🐛 **Bug Report**: GitHub Issues
- 💬 **Questions**: GitHub Discussions
- 📧 **Contact**: contact@example.com
- 📖 **Docs**: See README.md and FEATURES.md
- ⚙️ **API**: See API_GUIDE.md

---

## 🎉 Congratulations!

You now know everything to get started! 

**Next:** Read [FEATURES.md](FEATURES.md) for advanced capabilities.

**Then:** Check [API_GUIDE.md](API_GUIDE.md) for integration details.

**Finally:** Share your amazing forms! 🚀

---

**Happy Form Building! 💪**

*Last Updated: May 2, 2026*

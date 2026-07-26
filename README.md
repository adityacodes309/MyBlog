# Pink Bliss Blog - AI-Enhanced Web Application
**A modern, feature-rich blog platform powered by Node.js, MongoDB, and Google Gemini AI.**


---

## 🏗️ System Architecture & Tech Stack
* **Backend:** Node.js with Express.js
* **Database:** MongoDB (via Mongoose ODM)
* **Frontend:** Vanilla HTML5, CSS3 (with CSS Variables for theming), Vanilla JavaScript (ES6+)
* **AI Integration:** `@google/generative-ai` (Gemini 2.5 Flash model)
* **Design System:** Blogger.com-inspired aesthetics featuring glassmorphism, responsive flex/grid layouts, and micro-animations.

---

## ✨ Feature Implementation Details

### 1. Artificial Intelligence (Gemini Integration)
The application includes several specialized AI endpoints located in `server.js`. If the `GEMINI_API_KEY` is invalid or missing, the server utilizes a **Mock Fallback System** to prevent crashes and return simulated data.
* **Content Generator:** Generates a 300-500 word markdown blog post based on a user-provided title.
* **Auto-Tag Generator:** Analyzes content and returns a JSON array of 3-5 relevant one-word tags.
* **Blog Summarizer:** Provides a concise 2-3 sentence summary of a full blog post.
* **Sentiment Analysis:** A pre-save hook that analyzes post content upon publishing, assigning it a 'Positive', 'Neutral', or 'Negative' value.
* **Trending Topics Predictor:** Generates 3 catchy, trending blog post ideas to cure writer's block.
* **Thumbnail Predictor:** Analyzes content to determine a key subject, returning a dynamic Unsplash image URL (e.g., `https://source.unsplash.com/800x600/?nature`).
* **Chatbot Assistant:** A globally injected floating widget that maintains conversational context to assist users.

### 2. Core Blog Mechanics & Engagement
* **CRUD Operations:** Full Create, Read, Update, and Delete capabilities for blog posts.
* **Like System:** Users can like posts. Updates the MongoDB `likes` integer.
* **Bookmark System:** Saves bookmarked post IDs to MongoDB for logged-in users, and utilizes `localStorage` as a fallback for guest users.
* **Reading Time Estimator:** Calculates the time required to read a post based on word count.
* **Smart Recommendations:** Recommends 3 related posts at the bottom of articles based on matching AI-generated tags.

### 3. UI/UX & Global Features
* **Dark Mode Toggle:** Saves preference to `localStorage` and toggles CSS Variables (`--bg-color`, `--text-color`, `--card-bg`, etc.).
* **Dynamic Sidebar:** Automatically populates "Recent Posts" (newest 3) and extracts unique "Categories" directly from the database across all pages.
* **Google Translate:** Injected global widget allowing instant translation of the entire DOM into any language.
* **Advanced Dashboard:** Displays a personalized list of posts along with aggregated metrics (Likes, Reading Time, Sentiment) and a dedicated "My Bookmarks" tab.

---

## 📁 Project Directory Structure & Logic Routing

### Backend Logic
* **`server.js`:** The core entry point. 
  * Connects to MongoDB.
  * Defines Mongoose Schemas (`PostSchema`, `UserSchema`).
  * Hosts all `/api/posts` endpoints (GET, POST, PUT, DELETE, POST /like).
  * Hosts `/api/users/bookmark` endpoint.
  * Hosts all `/api/ai/*` endpoints with `callGemini()` helper function and mock fallbacks.

### Frontend Logic (`/public/js/`)
* **`global.js`:** Runs on every page. Handles Dark Mode, Chatbot UI injection, Google Translate injection, Contact Form interception, and Sidebar data fetching.
* **`script.js`:** Logic for `index.html`. Fetches all posts, handles `?category=` URL filtering, renders post cards, and attaches event listeners for Likes/Bookmarks.
* **`create-post.js`:** Interacts with AI endpoints (Generate, Tags, Thumbnail, Trending). Intercepts form submission to fetch Sentiment Analysis before executing the final POST request to save the blog.
* **`single-post.js`:** Extracts ID from URL, fetches individual post data, renders content, handles AI Summarizer fetching, and executes the Smart Recommendation tag-matching algorithm.
* **`dashboard.js`:** Fetches all posts, filters them for the specific user (or guest), displays advanced metrics, and handles post deletion.

### Frontend Views (`/public/`)
* **`index.html`:** Homepage grid of post cards.
* **`post.html`:** Full article view template.
* **`create-post.html` / `edit-post.html`:** Forms for creating/modifying posts.
* **`dashboard.html`:** User management and metrics view.
* **`contact.html`:** Form interface.
* **`css/style.css`:** Centralized stylesheet using `:root` variables for theming.

---

## 🗄️ Database Schemas (Mongoose)

**PostSchema:**
```javascript
{
    id: String (Unique UUID),
    title: String,
    author: String,
    date: String (Formatted Date),
    images: [String],
    content: String (HTML/Markdown),
    excerpt: String,
    category: String,
    tags: [String],
    likes: { type: Number, default: 0 },
    sentiment: String,
    readtime: String
}
```

**UserSchema:**
```javascript
{
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, default: 'user' },
    bookmarks: [String] // Array of Post IDs
}
```

---

## 🚀 Setup & Execution Instructions
1. Run `npm install` to install dependencies (`express`, `mongoose`, `dotenv`, `@google/generative-ai`).
2. Create a `.env` file in the root directory.
3. Add `GEMINI_API_KEY=your_actual_api_key_here`.
4. Run `npm start` (Executes `node server.js`).
5. Open `http://localhost:3000` in your browser.

// server.js

require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose'); 
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
 
app.use(express.static('public'));

// *** MongoDB Connection ***
const MONGODB_URI = 'mongodb://localhost:27017/pinkblissblog'; 


mongoose.connect(MONGODB_URI)
    .then(() => console.log('MongoDB connected successfully!'))
    .catch(err => console.error('MongoDB connection error:', err));

// *** Mongoose Schemas and Models ***

// User Schema
const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // Simple password storage for mini-project
    registeredAt: { type: Date, default: Date.now },
    bookmarks: { type: [String], default: [] }
});
const User = mongoose.model('User', UserSchema);

// Post Schema
const PostSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true }, // Custom ID for URL
    title: { type: String, required: true },
    author: { type: String, required: true },
    date: { type: String, required: true },
    readtime: { type: String, required: true },
    images: { type: [String], default: [] },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    tags: { type: [String], default: [] },
    likes: { type: Number, default: 0 },
    sentiment: { type: String, default: 'Neutral' },
    createdAt: { type: Date, default: Date.now }
});
const Post = mongoose.model('Post', PostSchema);


//  API Endpoints 

// NEW: User Registration API (MongoDB)
app.post('/api/register', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Please enter all fields' });
    }

    try {
        // Check if user already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Create new user (password stored directly for mini-project simplicity)
        const newUser = new User({ email, password });
        await newUser.save(); // Save to MongoDB

        console.log('New user registered (MongoDB):', newUser.email);
        res.status(201).json({ message: 'User registered successfully. You can now log in.' });

    } catch (error) {
        console.error('Error during registration (MongoDB):', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// NEW: User Login API (MongoDB)
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Please enter all fields' });
    }

    try {
        // Check if user exists
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Compare password (simple comparison for mini-project)
        if (user.password !== password) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        console.log('User logged in (MongoDB):', user.email);
        res.status(200).json({ message: 'Logged in successfully', user: { id: user._id, email: user.email } });

    } catch (error) {
        console.error('Error during login (MongoDB):', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});


app.get('/api/posts', async (req, res) => {
    const searchTerm = req.query.searchTerm;

    try {
        if (searchTerm) {
            const lowerCaseSearchTerm = searchTerm.toLowerCase();
            // MongoDB query for search
            const filteredPosts = await Post.find({
                $or: [
                    { title: { $regex: lowerCaseSearchTerm, $options: 'i' } }, // Case-insensitive search
                    { author: { $regex: lowerCaseSearchTerm, $options: 'i' } },
                    { content: { $regex: lowerCaseSearchTerm, $options: 'i' } },
                    { excerpt: { $regex: lowerCaseSearchTerm, $options: 'i' } },
                    { category: { $regex: lowerCaseSearchTerm, $options: 'i' } }
                ]
            });
            res.json(filteredPosts);
        } else {

            const allPosts = await Post.find({});
            res.json(allPosts);
        }
    } catch (error) {
        console.error('Error fetching posts (MongoDB):', error);
        res.status(500).json({ message: 'Server error fetching posts' });
    }
});

app.get('/api/posts/:id', async (req, res) => {
    const postId = req.params.id;
    try {
        const post = await Post.findOne({ id: postId }); // Custom 'id' field use
        if (post) {
            res.json(post);
        } else {
            res.status(404).send('Post not found');
        }
    } catch (error) {
        console.error('Error fetching single post (MongoDB):', error);
        res.status(500).json({ message: 'Server error fetching post' });
    }
});

// API endpoint for new post (MongoDB)
app.post('/api/posts', async (req, res) => {
    const newPostData = req.body;

    if (!newPostData.title) {
        return res.status(400).json({ error: 'Post title is required.' });
    }

    // Generate custom ID
    const postId = newPostData.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    newPostData.id = postId;

    // Add date and readtime if not provided
    newPostData.date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    if (!newPostData.readtime) {
        newPostData.readtime = `${Math.ceil((newPostData.content || '').split(' ').length / 200)} minutes`; 
    }
    
    // Handle images array
    if (typeof newPostData.images === 'string' && newPostData.images.trim() !== '') {
        newPostData.images = newPostData.images.split(',').map(img => img.trim());
    } else if (!Array.isArray(newPostData.images)) {
        newPostData.images = [];
    }

    try {
        const newPost = new Post(newPostData); 
        await newPost.save(); // Save to MongoDB

        console.log('New post added (MongoDB):', newPost.title);
        res.status(201).json(newPost);
    } catch (error) {
        console.error('Error creating post (MongoDB):', error);
        if (error.code === 11000) { // Duplicate key error (e.g., duplicate 'id')
            return res.status(400).json({ message: 'A post with this title already exists. Please choose a different title.' });
        }
        res.status(500).json({ message: 'Server error creating post' });
    }
});

// API endpoint to del specific post(MongoDB)
app.delete('/api/posts/:id', async (req, res) => {
    const postIdToDelete = req.params.id;

    try {
        const result = await Post.deleteOne({ id: postIdToDelete }); // Custom 'id' field 
        
        if (result.deletedCount > 0) {
            console.log(`Post with ID ${postIdToDelete} deleted successfully (MongoDB).`);
            res.status(200).json({ message: 'Post deleted successfully', id: postIdToDelete });
        } else {
            console.log(`Post with ID ${postIdToDelete} not found (MongoDB).`);
            res.status(404).json({ message: 'Post not found' });
        }
    } catch (error) {
        console.error('Error deleting post (MongoDB):', error);
        res.status(500).json({ message: 'Server error deleting post' });
    }
});

// --- NEW AI & FEATURE ENDPOINTS ---

// Like a post
app.post('/api/posts/:id/like', async (req, res) => {
    try {
        const post = await Post.findOne({ id: req.params.id });
        if (!post) return res.status(404).json({ message: 'Post not found' });
        
        post.likes = (post.likes || 0) + 1;
        await post.save();
        res.json({ likes: post.likes });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Bookmark a post for a user
app.post('/api/users/bookmark', async (req, res) => {
    const { userId, postId } = req.body;
    try {
        if (userId === 'guest_user' || !mongoose.Types.ObjectId.isValid(userId)) {
            // For mini-project, mock success for guest users
            return res.json({ message: 'Guest bookmark successful', bookmarks: [postId] });
        }

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (user.bookmarks.includes(postId)) {
            user.bookmarks = user.bookmarks.filter(id => id !== postId); // Remove bookmark
        } else {
            user.bookmarks.push(postId); // Add bookmark
        }
        await user.save();
        res.json({ bookmarks: user.bookmarks });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Helper for AI API calls
async function callGemini(prompt) {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_api_key_here') {
        throw new Error("MOCK_API");
    }
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    return result.response.text();
}

// AI: Generate Blog Content
app.post('/api/ai/generate', async (req, res) => {
    const { prompt } = req.body;
    try {
        const aiPrompt = `Write a comprehensive, engaging blog post about: "${prompt}". Use markdown formatting, include headings, and keep it around 300-500 words.`;
        const content = await callGemini(aiPrompt);
        res.json({ content });
    } catch (error) {
        // Fallback for demo
        res.json({ content: `# ${prompt}\n\nThis is a mock AI-generated post because a valid Gemini API key was not provided in the .env file. \n\n## The Magic of ${prompt}\nIsn't ${prompt} wonderful? It brings joy and inspiration to our lives. \n\n* Remember to set up your API key for real content!\n* Enjoy your Pink Bliss Blog!` });
    }
});

// AI: Summarize Content
app.post('/api/ai/summarize', async (req, res) => {
    const { content } = req.body;
    try {
        const prompt = `Summarize the following blog post in 2-3 short sentences:\n\n${content}`;
        const summary = await callGemini(prompt);
        res.json({ summary });
    } catch (error) {
        res.json({ summary: "Mock Summary: This post discusses fascinating concepts but you need an API key to see the real AI summary!" });
    }
});

// AI: Generate Tags
app.post('/api/ai/tags', async (req, res) => {
    const { content } = req.body;
    try {
        const prompt = `Generate 3 to 5 relevant one-word tags for the following blog post. Return ONLY a comma-separated list of tags (e.g., technology, coding, web).\n\n${content.substring(0, 500)}`;
        let tagsText = await callGemini(prompt);
        const tags = tagsText.split(',').map(t => t.trim().toLowerCase());
        res.json({ tags });
    } catch (error) {
        res.json({ tags: ['demo', 'mock', 'ai'] });
    }
});

// AI: Sentiment Analysis
app.post('/api/ai/sentiment', async (req, res) => {
    const { content } = req.body;
    try {
        const prompt = `Analyze the sentiment of this text. Reply with ONLY ONE WORD: Positive, Neutral, or Negative.\n\n${content.substring(0, 1000)}`;
        const sentiment = await callGemini(prompt);
        res.json({ sentiment: sentiment.trim() });
    } catch (error) {
        res.json({ sentiment: 'Positive (Mock)' });
    }
});

// AI: Chatbot
app.post('/api/ai/chat', async (req, res) => {
    const { message } = req.body;
    try {
        const prompt = `You are a helpful, friendly AI assistant for a blog website. Answer the user's question concisely. User: ${message}`;
        const reply = await callGemini(prompt);
        res.json({ reply });
    } catch (error) {
        res.json({ reply: "Hi there! I am currently running in Mock Mode because the Gemini API key is missing. Add your key to .env to chat with me!" });
    }
});

// AI: Thumbnail Generator (Unsplash Search URL)
app.post('/api/ai/thumbnail', async (req, res) => {
    const { content } = req.body;
    try {
        const prompt = `Based on this blog post content, suggest a single, specific English keyword for a stock image search. Respond with ONLY the keyword.\n\n${content.substring(0, 500)}`;
        const keyword = await callGemini(prompt);
        const imageUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(keyword.trim())}`;
        res.json({ imageUrl });
    } catch (error) {
        // Mock fallback
        res.json({ imageUrl: "https://placehold.co/800x600/FFD1DC/555555?text=Mock+AI+Thumbnail" });
    }
});

// AI: Trending Topics Predictor
app.get('/api/ai/trending', async (req, res) => {
    try {
        const prompt = `Suggest 3 trending and catchy blog post topics related to lifestyle, travel, or wellness. Return them as a JSON array of strings ONLY. Example: ["Topic 1", "Topic 2", "Topic 3"]`;
        const text = await callGemini(prompt);
        const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const topics = JSON.parse(cleaned);
        res.json({ topics });
    } catch (error) {
        res.json({ topics: ["The Rise of AI in Blogging", "Minimalist Travel Packing", "Mindfulness in 2026"] });
    }
});



// Routes which serve static HTML files from'public' folder 
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'contact.html'));
});

app.get('/create-post', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'create-post.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/edit-post', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'edit-post.html'));
});

app.get('/login-register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login-register.html'));
});

app.get('/post/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'post.html'));
});


app.listen(PORT, () => {
    console.log(`Server successfully started!`);
    console.log(`Server running on: http://localhost:${PORT}`);
    console.log('Open your browser and visit: http://localhost:3000');
});
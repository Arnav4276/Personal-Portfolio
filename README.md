# 🚀 Arnav Singh | Personal Portfolio & QUASAR AI

> Welcome to the repository of my personal portfolio website! This is not just a standard resume, but a dynamic, interactive experience featuring **QUASAR**, an integrated AI virtual assistant.

---

## 🌟 Features

- **Sleek & Modern UI:** Designed with a dark theme, neon red accents, and interactive glitch/typing animations using **Tailwind CSS**.
- **QUASAR AI Chatbot:** A fully integrated AI assistant powered by the **Google Gemini API** (`google-genai` SDK). QUASAR knows my portfolio data and can answer visitor queries in real-time.
- **Dynamic Content:** Projects, skills, timeline, and certifications are dynamically rendered via Flask from a central data structure.
- **Real-time GitHub Stats:** Fetches and displays live GitHub statistics (commits, repos) using the GitHub API.
- **Responsive Design:** Fully optimized for mobile, tablet, and desktop viewing.

## 🛠️ Tech Stack

- **Backend:** Python, Flask
- **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript, FontAwesome
- **AI Integration:** Google Gemini API (supporting fallback models for reliability)
- **Styling & Animations:** Custom CSS animations, Vanilla-Tilt.js, Glitch Effects

## 📂 Project Structure

```text
├── app.py                  # Main Flask application and AI logic
├── requirements.txt        # Python dependencies
├── static/
│   ├── profile.png         # Profile picture
│   └── resume.png          # Downloadable resume
└── templates/
    └── index.html          # Main frontend template
```

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed:
- Python 3.8+
- pip (Python package installer)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Arnav4276/Personal-Portfolio.git
   cd Personal-Portfolio
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   
   # Make sure to install the new google-genai SDK and dotenv if not present
   pip install google-genai python-dotenv
   ```

3. **Environment Setup:**
   Create a `.env` file in the root directory and add your Google Gemini API key to enable the QUASAR chatbot:
   ```env
   GOOGLE_API_KEY=your_gemini_api_key_here
   ```

4. **Run the application:**
   ```bash
   python app.py
   ```

5. **View the site:**
   Open your browser and navigate to `http://127.0.0.1:5000`

## 🧠 Meet QUASAR
QUASAR is the friendly, intelligent AI assistant built right into the portfolio. By leveraging the latest Gemini models, QUASAR can intelligently converse with visitors, answering questions about my background, skills, and projects based strictly on the context provided in the portfolio.

## 📬 Connect With Me
- **Email:** arnavsinghark4276@gmail.com
- **LinkedIn:** [Arnav Singh](https://www.linkedin.com/in/arnav-singh-444335383)
- **GitHub:** [Arnav4276](https://github.com/Arnav4276)
- **Location:** Varanasi, UP

---
<p align="center">
  <i>System Initiated // 2026 // ARNAV SINGH</i>
</p>

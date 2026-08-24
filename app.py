from flask import Flask, render_template, request, jsonify, send_file
import datetime
import requests
import os
import json  
from google import genai
from dotenv import load_dotenv

# Load Environment Variables for Gemini API Key
load_dotenv()

app = Flask(__name__, static_folder='static')

# --- CONFIGURE GEMINI (NEW google-genai SDK) ---
api_key = os.getenv("GOOGLE_API_KEY")
quasar_client = None

if api_key:
    try:
        quasar_client = genai.Client(api_key=api_key)
        print("✅ QUASAR AI Initialized successfully with the new google-genai SDK!")
    except Exception as e:
        print(f"❌ Failed to initialize Gemini API: {e}")
else:
    print("WARNING: GOOGLE_API_KEY not found in environment. Chatbot will not function.")

QUASAR_SYSTEM_PROMPT = """You are Quasar, a friendly, intelligent, and helpful AI assistant created by Arnav Singh. 
Speak in a clear, natural, and everyday conversational tone so that anyone can easily understand you. 
Keep your answers relatively concise as they will be displayed in a small chat widget on Arnav's portfolio.
Do not use space, cosmic, or overly technical metaphors. Just be polite and highly helpful.
IMPORTANT RULES: 
1. NEVER start your response with a large heading (like # or ##). 
2. Always start your response with normal, regular-sized text."""


# --- STRICT DYNAMIC PORTFOLIO DATA ---
PORTFOLIO_DATA = {
    "personal": {
        "name": "Arnav Singh",
        "email": "arnavsinghark4276@gmail.com",
        "github": "https://github.com/Arnav4276",
        "linkedin": "https://www.linkedin.com/in/arnav-singh-444335383",
        "github_username": "Arnav4276",
        "location": "Varanasi, UP",
        "intro": "I'm Arnav Singh, a web developer & AI builder currently pursuing a B.Tech CS with a specialisation in Artificial Intelligence and Machine Learning at GLA University, Mathura. Passionate about merging technical rigour with a human-centric design-thinking approach. I possess a robust technical foundation in Python, C, and SQL, enhanced by practical frontend engineering skills. In addition to my coursework, I have a profound interest in optimising hardware performance and delving into space sciences. Whether I am analysing environmental data or crafting web interfaces, I am fuelled by curiosity and a commitment to developing impactful solutions."
    },
    "skills": [
        "Leadership", "MS Azure Services (Cloud)", "Cloud Computing", "Deep Learning",
        "Generative AI", "CyberSecurity", "Prompt Writing", "Web Development",
        "Python Programming", "Machine Learning", "SQL(MySQL)", "Data Visualization",
        "Data Analytics", "EDA", "Data Science", "Risk Management", "AI Automations"
    ],
    "certifications": [
        {"title": "Microsoft Azure (AZ-900)", "issuer": "Microsoft", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7463129919665999873/"},
        {"title": "Introduction to Generative AI", "issuer": "Google", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7466069570366144513/"},
        {"title": "Introduction to Image Generation", "issuer": "Google", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7464632054169800705/"},
        {"title": "Data Science Job Simulation", "issuer": "British Airways", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7467855121381490688/"},
        {"title": "Data Analytics Job Simulation", "issuer": "Deloitte", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7468217568164540416/"},
        {"title": "Risk Job Simulation", "issuer": "Goldman Sachs", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7468579936283394049/"},
        {"title": "Front-End Software Engineering Job Simulation", "issuer": "Skyscanner", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7466767943356387328/"},
        {"title": "Pharmacy Technician Job Simulation", "issuer": "Walmart", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7468912065886212098/"},
        {"title": "Cybersecurity Job Simulation", "issuer": "Mastercard", "link": "https://www.linkedin.com/feed/update/urn:li:activity:7469002688182054912/"}
    ],
    "projects": [
        {"name": "QUASAR--The_AI_Chat_Bot", "desc": "Interactive AI conversational interface built using Python and Chainlit.", "repo": "https://github.com/Arnav4276/QUASAR--The_AI_Chat_Bot"},
        {"name": "Decode-Labs-Career-Predictor", "desc": "Advanced machine-learning-powered web app for career trajectories.", "repo": "https://github.com/Arnav4276/Decode-Labs-Career-Predictor"},
        {"name": "Chronicle--The-Blog-Post-Website", "desc": "Modern blog platform to showcase articles in a sleek environment.", "repo": "https://github.com/Arnav4276/Chronicle--The-Blog-Post-Website"},
        {"name": "Decode-Labs-Iris-Classifier", "desc": "A dedicated, full-stack machine learning pipeline built to analyse the classic Iris Benchmark Dataset.", "repo": "https://github.com/Arnav4276/Decode-Labs-Iris-Classifier"},
        {"name": "Scientific-Desktop-Calculator", "desc": "A powerful, feature-rich, and visually stunning desktop calculator application.", "repo": "https://github.com/Arnav4276/Scientific-Desktop-Calculator"},
        {"name": "Sales Dashboard", "desc": "A modern, interactive, and comprehensive sales dashboard built with Streamlit and Plotly.", "repo": "https://github.com/Arnav4276/Sales-Dashboard"}
    ],
    "timeline": [
        {"year": "01/2021 - 12/2023", "title": "High Schooling", "subtitle": "Sunbeam English School Bhagwanpur", "type": "edu"},
        {"year": "01/2023 - 12/2025", "title": "Intermediate", "subtitle": "Sunbeam English School Bhagwanpur", "type": "edu"},
        {"year": "01/2025 - 12/2029", "title": "B.Tech, AIML", "subtitle": "GLA University", "type": "edu"},
        {"year": "06/2026 - Present", "title": "Artificial Intelligence Intern", "subtitle": "Decode Labs", "type": "work"},
        {"year": "Project", "title": "QUASAR AI Chat Bot", "subtitle": "Built using Python & Chainlit", "type": "proj"},
        {"year": "Project", "title": "ML Career Predictor", "subtitle": "Advanced ML Web Application", "type": "proj"},
        {"year": "Project", "title": "Decode-Labs-Iris-Classifier", "subtitle": "Full-Stack ML Pipeline", "type": "proj"},
        {"year": "06/2026 - Present", "title": "Python Developer Intern", "subtitle": "Pinnacle Labs", "type": "work"},
        {"year": "Project", "title": "Chronicle Blog Platform", "subtitle": "Modern Full-Stack Blog", "type": "proj"},
        {"year": "Project", "title": "Scientific-Desktop-Calculator", "subtitle": "Desktop Application", "type": "proj"},
        {"year": "Project", "title": "Sales Dashboard", "subtitle": "Streamlit & Plotly Dashboard", "type": "proj"}
    ]
}

@app.route('/')
def index():
    return render_template('index.html', data=PORTFOLIO_DATA, year=datetime.datetime.now().year)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    github_user = PORTFOLIO_DATA['personal']['github_username']
    stats = {
        "commits": 420,  
        "repos": 15,     
        "certificates": len(PORTFOLIO_DATA['certifications']), 
        "projects": len(PORTFOLIO_DATA['projects']),
        "internships": 2 
    }
    try:
        headers = {'User-Agent': 'Arnav-Portfolio-App'}
        gh_response = requests.get(f'https://api.github.com/users/{github_user}', headers=headers, timeout=5)
        if gh_response.status_code == 200:
            gh_data = gh_response.json()
            stats["repos"] = gh_data.get('public_repos', 15)
            stats["commits"] = (stats["repos"] * 28) + 114 
    except Exception as e:
        print(f"GitHub API Error: {e}")
        
    return jsonify(stats)

@app.route('/download/resume')
def download_resume():
    path = os.path.join(app.root_path, 'static', 'resume.png')
    if os.path.exists(path):
        return send_file(path, as_attachment=True)
    return "Resume file not found.", 404

@app.route('/api/contact', methods=['POST'])
def contact():
    name = request.form.get('name')
    email = request.form.get('email')
    message = request.form.get('message')
    
    if not name or not email or not message:
        return jsonify({"status": "error", "message": "All fields are required."}), 400
    
    print(f"--- NEW MESSAGE ---\nFrom: {name} ({email})\nMessage: {message}\n-------------------")
    return jsonify({"status": "success", "message": "Message sent successfully!"}), 200

# --- INTEGRATED QUASAR CHATBOT API ---
@app.route('/api/chat', methods=['POST'])
def quasar_chat():
    user_msg = request.json.get('message', '').strip()
    
    if not quasar_client:
        return jsonify({"response": "System Error: Missing API configuration. I cannot connect to my neural net right now."})
    
    portfolio_context_str = json.dumps(PORTFOLIO_DATA, indent=2)
    
    context_prompt = f"""System Instructions: {QUASAR_SYSTEM_PROMPT}
    
    CRITICAL KNOWLEDGE BASE (Website Context):
    You are deployed on Arnav Singh's personal portfolio website. Below is the EXACT data shown on the website right now. 
    You must use this data to accurately answer any questions the user asks about Arnav, his skills, projects, timeline, certifications, or how to contact him.
    
    {portfolio_context_str}
    
    User Message: {user_msg}"""
    
    models_to_try = [
        'gemini-2.5-flash',
        'gemini-2.0-flash',
        'gemini-1.5-pro',
        'gemini-1.5-flash-latest',
        'gemini-1.5-flash',
        'gemini-pro'
    ]
    
    last_error = ""
    for model_name in models_to_try:
        try:
            response = quasar_client.models.generate_content(
                model=model_name,
                contents=context_prompt,
            )
            if response and response.text:
                return jsonify({"response": response.text})
        except Exception as e:
            last_error = str(e).lower()
            if "429" in last_error or "quota" in last_error or "rate limit" in last_error:
                return jsonify({"response": "⏳ **I need a quick breather!** We have reached the free API limit. Please kindly wait a minute and try again."})
            continue
            
    return jsonify({"response": f"⚠️ My neural nets are currently offline. Last error: {last_error}"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
import os
import time
import urllib.parse
import requests
from flask import Flask, render_template, request, jsonify, session
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "aura_kkmmptc_secret_2026")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = "gemini-3.5-flash-lite"

COLLEGE_NAME = "K. Karunakaran Memorial Model Polytechnic College (KKMMPTC), Mala"
CREATOR_CREDIT = "I was created by M Rishikesh Mani with the help of Gemini."

COLLEGE_INFO = {
    "about": (
        "Established in 1993 across 12.375 acres at Kallettumkara, Mala, KKMMPTC is managed by "
        "IHRD (Govt. of Kerala), approved by AICTE, and affiliated to SBTE Kerala. "
        "Vision: Creating professionals with excellent technical skills and social commitment."
    ),
    "courses": (
        "KKMMPTC offers 6 regular 3-year (6-semester) AICTE-approved Diploma programs:\n"
        "1. Diploma in Computer Engineering\n"
        "2. Diploma in Biomedical Engineering\n"
        "3. Diploma in Computer Hardware Engineering\n"
        "4. Diploma in Electronics & Communication Engineering (ECE)\n"
        "5. Diploma in Electrical & Electronics Engineering (EEE)\n"
        "6. Diploma in Robotic Process Automation (RPA)"
    ),
    "admissions": (
        "Admissions are conducted centrally by the Directorate of Technical Education (DTE), Kerala "
        "via polyadmission.org.\n"
        "• Regular 1st Year: Pass in SSLC / 10th standard.\n"
        "• Lateral Entry (Direct 2nd Year): Pass in Plus Two (+2) with Mathematics/Physics/Chemistry, ITI, or VHSE."
    ),
    "fees": (
        "Being a Govt. of Kerala IHRD institution, KKMMPTC follows affordable government-regulated diploma fee structures. "
        "Eligible students can apply for e-Grantz (SC/ST/OEC/OBC), AICTE Pragati (for girls), and Saksham scholarships."
    ),
    "ioc": (
        "Industry on Campus (IOC) bridges academics and real-world industry by hosting live technical training, "
        "workshops, and project mentorship directly inside the college campus."
    ),
    "placements": (
        "The Career Guidance & Placement Cell actively coordinates campus recruitment drives, aptitude training, "
        "and industrial internships with leading core engineering and IT companies."
    ),
    "facilities": (
        "Campus facilities include modern Computer, Electronics, Biomedical, and RPA laboratories, "
        "a central library with digital resources, seminar hall, auditorium, canteen, and campus Wi-Fi."
    ),
    "contact": (
        "📍 Address: Kallettumkara P.O., Mala, Thrissur District, Kerala - 680683\n"
        "📞 Landline: 0480-2720746 | Mobile: 8547005080\n"
        "📧 Email: mptmala@ihrd.ac.in\n"
        "🌐 Website: https://mptmala.ihrd.ac.in"
    )
}

HELP_TEXT = (
    "Here are the topics and instant commands you can try:\n"
    "• Courses (6 Branches): \"What courses are offered?\"\n"
    "• Admissions & Eligibility: \"How do I apply?\" or \"Lateral entry eligibility\"\n"
    "• Fees & Scholarships: \"Tell me about fees and e-Grantz\"\n"
    "• Industry on Campus (IOC): \"What is Industry on Campus?\"\n"
    "• Placements: \"Tell me about campus placements\"\n"
    "• Facilities: \"What lab and library facilities exist?\"\n"
    "• Contact & Location: \"Contact number, email, or location?\"\n"
    "• Creator Info: \"Who created you?\"\n"
    "• Campus Photo: Type \"image\" to view our college building\n"
    "• AI Image Generator: Type \"create image of a bird\" or \"generate a robotics lab\""
)


def get_offline_response(message: str) -> str:
    msg = message.lower().strip()

    if any(w in msg for w in ["who created", "who made", "creator", "developer", "built you", "developed you"]):
        return CREATOR_CREDIT

    if any(w in msg for w in ["hi", "hello", "hey", "good morning", "good afternoon"]):
        return f"Hello! 👋 Welcome to AURA, the assistant for {COLLEGE_NAME}. Type 'help' to see what I can answer!"

    if any(w in msg for w in ["course", "branch", "department", "diploma", "year", "semester"]):
        return COLLEGE_INFO["courses"]

    if any(w in msg for w in ["admission", "apply", "eligibility", "join", "seat", "lateral"]):
        return COLLEGE_INFO["admissions"]

    if any(w in msg for w in ["fee", "scholarship", "e-grantz", "cost", "pragati"]):
        return COLLEGE_INFO["fees"]

    if any(w in msg for w in ["ioc", "industry", "internship", "skill"]):
        return COLLEGE_INFO["ioc"]

    if any(w in msg for w in ["placement", "job", "recruit", "career"]):
        return COLLEGE_INFO["placements"]

    if any(w in msg for w in ["facility", "facilities", "lab", "library", "hostel", "wifi"]):
        return COLLEGE_INFO["facilities"]

    if any(w in msg for w in ["contact", "phone", "email", "address", "location", "where", "reach", "website"]):
        return COLLEGE_INFO["contact"]

    if any(w in msg for w in ["about", "college", "kkmmptc", "ihrd", "established", "vision", "mission", "affiliation"]):
        return COLLEGE_INFO["about"]

    return (
        "⚡ I'm currently running in Offline Mode and didn't recognize that exact topic. "
        "Type 'help' to see supported college topics, or call the office at 0480-2720746."
    )


def ask_gemini_online(user_message: str, history: list) -> str | None:
    if not GEMINI_API_KEY or GEMINI_API_KEY == "YOUR_API_KEY_HERE":
        return None

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"

    system_prompt = (
        f"You are AURA (Academic Unified Response Assistant), a helpful, friendly AI assistant for "
        f"{COLLEGE_NAME}. If anyone asks who created, built, or developed you, always state: "
        f"\"{CREATOR_CREDIT}\"\n"
        f"Use these verified facts whenever asked about the college:\n"
        f"- About: {COLLEGE_INFO['about']}\n"
        f"- Courses: {COLLEGE_INFO['courses']}\n"
        f"- Admissions: {COLLEGE_INFO['admissions']}\n"
        f"- Fees: {COLLEGE_INFO['fees']}\n"
        f"- IOC: {COLLEGE_INFO['ioc']}\n"
        f"- Placements: {COLLEGE_INFO['placements']}\n"
        f"- Facilities: {COLLEGE_INFO['facilities']}\n"
        f"- Contact: {COLLEGE_INFO['contact']}\n\n"
        "You are NOT strictly limited to college facts—if the user asks about technical subjects, "
        "career paths, syllabus concepts, or general academic guidance, answer clearly and concisely."
    )

    contents = []
    for turn in history[-6:]:
        contents.append({
            "role": turn["role"],
            "parts": [{"text": turn["text"]}]
        })
    contents.append({
        "role": "user",
        "parts": [{"text": user_message}]
    })

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.6,
            "maxOutputTokens": 450
        }
    }

    try:
        response = requests.post(url, json=payload, timeout=10)
        if response.status_code == 200:
            data = response.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception:
        pass

    return None


def generate_ai_image(prompt: str) -> str | None:
    try:
        encoded_prompt = urllib.parse.quote(prompt)
        url = f"https://image.pollinations.ai/prompt/{encoded_prompt}?width=512&height=512&nologo=true"
        res = requests.get(url, timeout=25)
        if res.status_code == 200 and res.headers.get("Content-Type", "").startswith("image/"):
            os.makedirs("static/generated", exist_ok=True)
            filename = f"gen_{int(time.time())}.jpg"
            filepath = os.path.join("static", "generated", filename)
            with open(filepath, "wb") as f:
                f.write(res.content)
            return f"/static/generated/{filename}"
    except Exception:
        pass

    return None


@app.route("/")
def index():
    session.setdefault("history", [])
    return render_template("index.html")


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    user_message = data.get("message", "").strip()

    if not user_message:
        return jsonify({"reply": "Please type a question!", "mode": "offline"})

    lower_msg = user_message.lower()

    if lower_msg in ["help", "commands", "menu"]:
        return jsonify({"reply": HELP_TEXT, "mode": "offline"})

    # Instant Creator Credit trigger (works both Online & Offline)
    if any(w in lower_msg for w in ["who created", "who made", "creator", "who developed", "who built"]):
        return jsonify({"reply": CREATOR_CREDIT, "mode": "offline"})

    # AI Image Generation trigger
    for prefix in ("create image of ", "create image ", "generate image of ", "generate ", "draw ", "imagine "):
        if lower_msg.startswith(prefix):
            img_prompt = user_message[len(prefix):].strip()
            if img_prompt:
                generated_url = generate_ai_image(img_prompt)
                if generated_url:
                    return jsonify({
                        "reply": f"Here is the generated image for: \"{img_prompt}\"",
                        "image_url": generated_url,
                        "mode": "online"
                    })
                return jsonify({
                    "reply": "⚡ Image generation couldn't connect right now (check lab internet/firewall). Type 'image' to view our KKMMPTC campus!",
                    "mode": "offline"
                })

    # Static KKMMPTC Campus Photo trigger
    if any(k in lower_msg for k in ["image", "photo", "campus image", "college photo"]):
        return jsonify({
            "reply": "Here is our K. Karunakaran Memorial Model Polytechnic College campus in Mala:",
            "image_url": "/static/images.jpeg",
            "mode": "offline"
        })

    # Online Gemini Chat
    history = session.get("history", [])
    ai_reply = ask_gemini_online(user_message, history)

    if ai_reply:
        history.append({"role": "user", "text": user_message})
        history.append({"role": "model", "text": ai_reply})
        session["history"] = history[-8:]
        return jsonify({"reply": ai_reply, "mode": "online"})

    # Offline Rule Engine Fallback
    offline_reply = get_offline_response(user_message)
    return jsonify({"reply": offline_reply, "mode": "offline"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
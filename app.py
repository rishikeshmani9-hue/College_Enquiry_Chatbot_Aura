import base64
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
CF_ACCOUNT_ID = os.getenv("CF_ACCOUNT_ID", "").strip()
CF_API_TOKEN = os.getenv("CF_API_TOKEN", "").strip()

COLLEGE_NAME = "K. Karunakaran Memorial Model Polytechnic College (KKMMPTC), Mala"
CREATOR_CREDIT = "I was created by M Rishikesh Mani with the help of Gemini."

COLLEGE_INFO = {
    "about": (
        "**About K. Karunakaran Memorial Model Polytechnic College (KKMMPTC), Mala**\n"
        "• Established: 1993 under IHRD (Government of Kerala Undertaking)\n"
        "• Campus: 12.375-acre lush green campus at Kallettumkara P.O., Thrissur District, Kerala – 680 683\n"
        "• Strength: 680 students and 10 dedicated teaching faculty members\n"
        "• Official Website: https://kkmmptc.com"
    ),
    "staff": (
        "**Principal & Administrative Staff — KKMMPTC Mala**\n\n"
        "**Principal**\n"
        "• Smt. Asha R\n"
        "  Email: ashashivin1@gmail.com | Phone: 94469 58471\n\n"
        "**Administrative Staff**\n"
        "• JS. Superintendent: FILLY K J\n"
        "• Technical Store Keeper: SREELATHA C T\n"
        "• Data Entry Operators: LIJA A R, NANDHANA MUKUND\n"
        "• Office Assistant: SRUTHI P S\n"
        "• Last Grade Servants: Smt. PREETHI M G, SMITHA P S\n"
        "• P.T. Sweepers: KHAIRUNNISA V K, BINDU A R, MOVISHA A M\n"
        "• Security Guards: LOHITHAKSHAN C C, ASOKAN T S"
    ),
    "courses": (
        "**3-Year Full-Time Diploma Programmes Offered (SBTE Kerala)**\n"
        "1. Computer Hardware Engineering\n"
        "2. Biomedical Engineering\n"
        "3. Electronics Engineering\n"
        "4. Computer Engineering\n"
        "5. Electrical and Electronics Engineering\n"
        "6. Robotic Process Automation"
    ),
    "admission": (
        "**Admissions & Lateral Entry**\n"
        "• Regular Diploma (1st Year): Based on SSLC / THSLC marks through the centralized DTE Kerala portal.\n"
        "• Lateral Entry (Direct 2nd Year): Open to +2 (VHSE / Science) and ITI candidates.\n"
        "• Online One-Time Registration Portal: https://www.polyadmission.org\n"
        "• Admission Desk: 0480-2720746 | Mobile: 8547005080 | Email: mptmala@ihrd.ac.in (Mon–Sat, 9 AM – 4 PM)"
    ),
    "admissions": (
        "**Admissions & Lateral Entry**\n"
        "• Regular Diploma (1st Year): Based on SSLC / THSLC marks through the centralized DTE Kerala portal.\n"
        "• Lateral Entry (Direct 2nd Year): Open to +2 (VHSE / Science) and ITI candidates.\n"
        "• Online One-Time Registration Portal: https://www.polyadmission.org\n"
        "• Admission Desk: 0480-2720746 | Mobile: 8547005080 | Email: mptmala@ihrd.ac.in (Mon–Sat, 9 AM – 4 PM)"
    ),
    "placements": (
        "**Placement Cell & Industry Collaboration**\n"
        "• Dedicated Placement Cell & Industry on Campus initiatives bridging diploma training with real-world engineering.\n"
        "• Industry Partners: Lightner Power Control Private Limited & Pilotsmith (India) Pvt. Ltd."
    ),
    "scholarships": (
        "**Scholarships & Fee Concessions**\n"
        "• e-Grantz (SC Department)\n"
        "• e-Grantz for Fisheries\n"
        "• APJ Abdul Kalam Scholarship\n"
        "• Snehapoorvam Scholarship\n"
        "• Merit Scholarship (NSP)\n"
        "• Vidya Samunnadhi Scholarship\n"
        "• Yashasvi Scholarship (AICTE)"
    ),
    "industry": (
        "**Industry Collaboration & Industry on Campus**\n"
        "• Lightner Power Control Private Limited\n"
        "• Pilotsmith (India) Pvt. Ltd\n"
        "• Dedicated Placement Cell & Industry on Campus initiatives bridging diploma training with real-world engineering."
    ),
    "activities": (
        "**Campus Clubs, Cells & Student Activities**\n"
        "• NSS (National Service Scheme) & Bhoomithrasena Club\n"
        "• Technical Club, IIC (Institution's Innovation Council) & Placement Cell\n"
        "• Sports and Arts, PTA, College Senate, Academic Council & IQAC\n"
        "• Student Welfare Cells: Women Grievance Cell, Anti Ragging Cell & Anti-Drug Cell"
    ),
    "facilities": (
        "**Campus Facilities**\n"
        "• Modern classrooms and department-specific engineering labs\n"
        "• Extensive central library\n"
        "• Seminar hall, auditorium, and campus canteen"
    ),
    "contact": (
        "**Contact & Location — KKMMPTC Mala**\n"
        "• Address: The Principal, K. Karunakaran Memorial Model Polytechnic College, Kallettumkara P.O., Thrissur District, Kerala – 680 683\n"
        "• Office Phone: 0480-2720746\n"
        "• Mobile: 8547005080\n"
        "• Principal Direct: Smt. Asha R — 94469 58471 | ashashivin1@gmail.com\n"
        "• Office Email: mptmala@ihrd.ac.in\n"
        "• Office Hours: Monday – Saturday, 9:00 AM – 4:00 PM\n"
        "• Website: https://kkmmptc.com"
    ),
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
    "• AI Image Generator: \"Generate a futuristic robotics lab\""
)


COLLEGE_INFO["fees"] = COLLEGE_INFO["scholarships"]
COLLEGE_INFO["ioc"] = COLLEGE_INFO["about"]

COLLEGE_INFO["fees"] = COLLEGE_INFO["scholarships"]
COLLEGE_INFO["ioc"] = COLLEGE_INFO["about"]

def get_offline_response(message: str) -> str:
    msg = message.lower().strip()

    if any(w in msg for w in ["who created", "who made", "creator", "developer", "built you", "developed you"]):
        return CREATOR_CREDIT

    if any(w in msg for w in ["hi", "hello", "hey", "good morning", "good afternoon"]):
        return f"Hello! 👋 Welcome to AURA, the assistant for {COLLEGE_NAME}. Tap the Menu button or type 'help' to explore topics!"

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

    if any(w in msg for w in ["principal", "asha", "staff", "superintendent", "office assistant", "store keeper", "clerk", "guard", "sweeper", "filly", "sreelatha", "lija", "nandhana", "sruthi"]):
        return COLLEGE_INFO["staff"]

    if any(w in msg for w in ["club", "nss", "bhoomithrasena", "cell", "ragging", "grievance", "iqac", "senate", "iic", "sports", "arts", "activities"]):
        return COLLEGE_INFO["activities"]

    if any(w in msg for w in ["industry", "lightner", "pilotsmith", "placement", "company", "collaboration"]):
        return COLLEGE_INFO["industry"]

    if any(w in msg for w in ["fee", "scholarship", "egrantz", "e-grantz", "yashasvi", "snehapoorvam", "merit", "kalam"]):
        return COLLEGE_INFO["scholarships"]

    if any(w in msg for w in ["contact", "phone", "email", "address", "location", "where", "reach", "website"]):
        return COLLEGE_INFO["contact"]

    if any(w in msg for w in ["about", "college", "kkmmptc", "ihrd", "established", "vision", "mission", "affiliation"]):
        return COLLEGE_INFO["about"]

    return (
        "⚡ I'm currently running in Offline Mode and didn't recognize that exact topic. "
        "Tap the Menu button to see supported college topics, or call the office at 0480-2720746."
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
        f"- Principal & Staff: {COLLEGE_INFO['staff']}\n"
        f"- Scholarships: {COLLEGE_INFO['scholarships']}\n"
        f"- Industry Collaboration: {COLLEGE_INFO['industry']}\n"
        f"- Clubs & Cells: {COLLEGE_INFO['activities']}\n"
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
    if CF_ACCOUNT_ID and CF_API_TOKEN:
        cf_url = f"https://api.cloudflare.com/client/v4/accounts/{CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell"
        headers = {
            "Authorization": f"Bearer {CF_API_TOKEN}",
            "Content-Type": "application/json"
        }
        try:
            res = requests.post(cf_url, headers=headers, json={"prompt": prompt, "steps": 4}, timeout=30)
            if res.status_code == 200:
                if res.headers.get("Content-Type", "").startswith("image/"):
                    b64 = base64.b64encode(res.content).decode("utf-8")
                    return f"data:image/jpeg;base64,{b64}"
                data = res.json()
                img_b64 = data.get("result", {}).get("image")
                if img_b64:
                    return f"data:image/jpeg;base64,{img_b64}"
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

    if any(w in lower_msg for w in ["who created", "who made", "creator", "who developed", "who built"]):
        return jsonify({"reply": CREATOR_CREDIT, "mode": "offline"})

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
                    "reply": "⚡ The free AI image server is busy right now. Please wait 5 seconds and try again!",
                    "mode": "offline"
                })

    history = session.get("history", [])
    ai_reply = ask_gemini_online(user_message, history)

    if ai_reply:
        history.append({"role": "user", "text": user_message})
        history.append({"role": "model", "text": ai_reply})
        session["history"] = history[-8:]
        return jsonify({"reply": ai_reply, "mode": "online"})

    offline_reply = get_offline_response(user_message)
    return jsonify({"reply": offline_reply, "mode": "offline"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
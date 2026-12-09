import re
from datetime import datetime
import base64
import os
import time
import urllib.parse
import requests
from flask import Flask, render_template, request, jsonify, session
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0
app.secret_key = os.getenv("SECRET_KEY", "aura_kkmmptc_secret_2026")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = "gemini-3.5-flash-lite"
CF_ACCOUNT_ID = os.getenv("CF_ACCOUNT_ID", "").strip()
CF_API_TOKEN = os.getenv("CF_API_TOKEN", "").strip()

COLLEGE_NAME = "K. Karunakaran Memorial Model Polytechnic College (KKMMPTC), Mala"
CREATOR_CREDIT = "I was created by M Rishikesh Mani with the help of Gemini."


import urllib.request
import html as html_lib

def sync_kkmmptc_website():
    """Fetch latest announcements, tickers, and updates live from https://kkmmptc.com"""
    import re
    try:
        req = urllib.request.Request(
            "https://kkmmptc.com/",
            headers={"User-Agent": "Mozilla/5.0 (AURA-KKMMPTC-Assistant)"}
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            raw = resp.read().decode("utf-8", errors="ignore")

        # Extract clean visible text snippets from marquee/notices/links
        cleaned = re.sub(r"<script.*?</script>|<style.*?</style>", " ", raw, flags=re.DOTALL | re.IGNORECASE)
        tags = re.findall(r">(.*?)<", cleaned, flags=re.DOTALL)
        highlights = []
        keywords = ("timetable", "exam", "admission", "notification", "workshop", "2026", "2027", "result", "circular", "semester", "first aid", "ai ")
        for t in tags:
            txt = " ".join(html_lib.unescape(t).split()).strip(" •|-–")
            if 18 <= len(txt) <= 180 and any(k in txt.lower() for k in keywords):
                if txt not in highlights:
                    highlights.append(txt)

        ts = datetime.now().strftime("%d %b %Y, %I:%M %p")
        if highlights:
            top_items = "\n".join(f"• {item}" for item in highlights[:7])
            COLLEGE_INFO["notices"] = (
                f"**Live Synced Notices & Events from kkmmptc.com** *(Synced: {ts})*\n"
                f"{top_items}"
            )
            return True, f"Synced {len(highlights[:7])} live items from kkmmptc.com at {ts}"
        return True, f"Connected to kkmmptc.com at {ts} (no new ticker items beyond cached notices)"
    except Exception as e:
        return False, f"Offline / sync skipped ({e})"

COLLEGE_INFO = {
    "about": (
        "**About K. Karunakaran Memorial Model Polytechnic College (KKMMPTC), Kallettumkara**\n"
        "• Established: 1993 under IHRD (Autonomous Institution, Government of Kerala)\n"
        "• Affiliation & Approval: Affiliated with SBTE Kerala & Approved by AICTE, New Delhi\n"
        "• Campus: 12.375-acre lush green campus at Kallettumkara P.O., Thrissur District, Kerala – 680 683\n"
        "• Highlights: 30+ years of excellence, 92% placement rate, pioneering Industry-on-Campus (IOC) training\n"
        "• Official Website: https://kkmmptc.com | Legacy IHRD Portal: https://mptmala.ihrd.ac.in"
    ),
    "staff": (
        "**Principal, Department HODs & Administrative Staff — KKMMPTC Kallettumkara**\n\n"
        "**Principal**\n"
        "• Deepthi S (KKM Model Polytechnic College, Kallettumkara)\n"
        "  Email: mptmala.ihrd@gmail.com | Phone: 0480-2720746\n"
        "• Legacy Portal Principal Record: Smt. Asha R (94469 58471 | ashashivin1@gmail.com)\n\n"
        "**Heads of Departments (HODs)**\n"
        "• Bio-Medical Engineering (BM): NISHA P V (bm.mptmala@ihrd.ac.in)\n"
        "• Computer Science & Technology (CG): RAJI R (cm.mptmala@ihrd.ac.in)\n"
        "• Computer Engineering (CT): RAJI R (ct.mptmala@ihrd.ac.in)\n"
        "• Electrical & Electronics Engineering (EEE): Dwitheesh Kumar (eee.mptmala@ihrd.ac.in)\n"
        "• Electronics Engineering (EL): NISHA P V (el.mptmala@ihrd.ac.in)\n"
        "• Robotic Process Automation (RPA): ULSAH R (rpa.mptmala@ihrd.ac.in)\n\n"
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
        "**3-Year Full-Time Diploma Programmes Offered (60 Seats Each)**\n"
        "1. **Bio-Medical Engineering (BM)** — HOD: NISHA P V | Email: bm.mptmala@ihrd.ac.in\n"
        "2. **Computer Science and Technology (CG)** — HOD: RAJI R | Email: cm.mptmala@ihrd.ac.in\n"
        "3. **Computer Engineering (CT)** — HOD: RAJI R | Email: ct.mptmala@ihrd.ac.in\n"
        "4. **Electrical & Electronics Engineering (EEE)** — HOD: Dwitheesh Kumar | Email: eee.mptmala@ihrd.ac.in\n"
        "5. **Electronics Engineering (EL)** — HOD: NISHA P V | Email: el.mptmala@ihrd.ac.in\n"
        "6. **Robotic Process Automation (RPA)** — HOD: ULSAH R | Email: rpa.mptmala@ihrd.ac.in\n\n"
        "💡 *Ask about any specific branch (e.g., 'Tell me about CT' or 'RPA labs and career paths') for full HOD, lab, and career details!*"
    ),
    "dept_bm": (
        "**Bio-Medical Engineering (Code: BM) — KKMMPTC**\n"
        "• **HOD:** NISHA P V | **Email:** bm.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry available)\n"
        "• **Focus:** Medical electronic equipment, hospital diagnostic devices, ECG/EEG systems, ICU ventilators, dialysis units, medical imaging & clinical safety standards\n"
        "• **Laboratories (3):** Biomedical Instrumentation Lab, Clinical Equipment Calibration Unit, Medical Signal Processing Lab\n"
        "• **Career Paths:** Biomedical Service Engineer, Medical Device Testing Specialist, Clinical Application Specialist"
    ),
    "dept_cg": (
        "**Computer Science and Technology (Code: CG) — KKMMPTC**\n"
        "• **HOD:** RAJI R | **Email:** cm.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry available)\n"
        "• **Focus:** Programming, software development, computer systems, databases, networking & web technologies\n"
        "• **Laboratories (4):** Programming & Software Development Lab, Database Systems Lab, Computer Networking Lab, Web Technologies Lab\n"
        "• **Career Paths:** Junior Software Developer, Web Application Developer, Database Support Engineer, Network Support Technician"
    ),
    "dept_ct": (
        "**Computer Engineering (Code: CT) — KKMMPTC**\n"
        "• **HOD:** RAJI R | **Email:** ct.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry available)\n"
        "• **Focus:** Computer programming, software development, web & mobile apps, Python/Java, database administration & AI basics\n"
        "• **Key Laboratories (26 Total):** Engineering Drawing with CAD, Foundational IT Skills, Engineering Workshop Practice, FEEE Lab, Programming in C Lab, DBMS Lab, OOP Lab, Computer Hardware & System Administration Lab, Data Structures Lab, Web Programming Lab, UI/UX Design Lab, Cyber Security Lab, AI & Machine Learning Lab, IoT Lab, plus electives (Mobile App Dev, Network Infrastructure, Digital Marketing, Data Science & Analytics, Virtualization & Cloud Computing, Prompt Engineering & Generative AI, Full Stack Web Dev, Ethical Hacking)\n"
        "• **Career Paths:** Junior Software Developer, Web Application Developer, QA Software Tester"
    ),
    "dept_eee": (
        "**Electrical & Electronics Engineering (Code: EEE) — KKMMPTC**\n"
        "• **HOD:** Dwitheesh Kumar (HOD, in charge) | **Email:** eee.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry available)\n"
        "• **Focus:** Electrical power, machines, power electronics, solar PV installations & industrial motor drives\n"
        "• **Laboratories (4):** Electrical Machines Laboratory, Power Electronics & Drives Lab, Electrical Wiring Workshop, Solar Testing Bench\n"
        "• **Career Paths:** Electrical Supervisor, Power Plant Technical Assistant, Solar System Installer"
    ),
    "dept_el": (
        "**Electronics Engineering (Code: EL) — KKMMPTC**\n"
        "• **HOD:** NISHA P V | **Email:** el.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry to S3 for Plus Two Science / VHSE / ITI)\n"
        "• **Focus:** Analog & digital circuits, microcontrollers (ARM, AVR, 8051), embedded C programming, VLSI design, PCB fabrication & high-frequency communication systems\n"
        "• **Laboratories (4):** Analog & Digital Circuits Laboratory, Embedded Systems & Microcontroller Lab, Communication Systems & Microwave Engineering Lab, Industrial PCB Design & Hardware Fabrication Unit\n"
        "• **Career Paths:** Embedded Systems Developer, PCB Design Engineer, Telecom Technical Officer, Automation Technician"
    ),
    "dept_rpa": (
        "**Robotic Process Automation (Code: RPA) — KKMMPTC**\n"
        "• **HOD:** ULSAH R (HOD, in charge) | **Email:** rpa.mptmala@ihrd.ac.in | **Phone:** 0480-2720746\n"
        "• **Duration & Intake:** 3 Years (6 Semesters), 60 Seats\n"
        "• **Eligibility:** SSLC / THSLC with Mathematics, Science and English (Lateral entry available)\n"
        "• **Focus:** Industrial robotics, sensor integration, PLC, mechatronics, SCADA systems & UiPath RPA workflow creation\n"
        "• **Laboratories (4):** Industrial Robotics Lab, PLC & SCADA Workstation, Sensor & Pneumatics Lab, UiPath RPA Lab\n"
        "• **Career Paths:** Robotics Maintenance Technician, PLC Programmer, UiPath RPA Developer"
    ),
    "admission": (
        "**Admissions & Lateral Entry (2026–27)**\n"
        "• Regular Diploma (1st Year): Based on SSLC / THSLC marks (Mathematics, Science & English) through DTE Kerala centralized admission.\n"
        "• Lateral Entry (Direct 2nd Year / S3): Open to Plus Two Science / VHSE and ITI candidates.\n"
        "• Online Admission Portal: https://www.polyadmission.org\n"
        "• Admission Desk: 0480-2720746 | Mobile: +91 8547005080 | Email: mptmala.ihrd@gmail.com (Mon–Sat, 9 AM – 4 PM)"
    ),
    "admissions": (
        "**Admissions & Lateral Entry (2026–27)**\n"
        "• Regular Diploma (1st Year): Based on SSLC / THSLC marks (Mathematics, Science & English) through DTE Kerala centralized admission.\n"
        "• Lateral Entry (Direct 2nd Year / S3): Open to Plus Two Science / VHSE and ITI candidates.\n"
        "• Online Admission Portal: https://www.polyadmission.org\n"
        "• Admission Desk: 0480-2720746 | Mobile: +91 8547005080 | Email: mptmala.ihrd@gmail.com (Mon–Sat, 9 AM – 4 PM)"
    ),
    "scholarships": (
        "**Scholarships & Fee Concessions**\n"
        "• e-Grantz (SC Department) & e-Grantz for Fisheries\n"
        "• APJ Abdul Kalam Scholarship\n"
        "• Snehapoorvam Scholarship\n"
        "• Merit Scholarship (NSP)\n"
        "• Vidya Samunnadhi Scholarship\n"
        "• Yashasvi Scholarship (AICTE)"
    ),
    "fees": (
        "**Fees, Scholarships & Concessions**\n"
        "• Government / IHRD regulated diploma fee structure with full fee concessions for eligible categories.\n"
        "• Scholarships: e-Grantz (SC & Fisheries), APJ Abdul Kalam Scholarship, Snehapoorvam, Merit Scholarship (NSP), Vidya Samunnadhi & Yashasvi (AICTE)."
    ),
    "placements": (
        "**Placements & Industry on Campus (IOC) — 92% Placement Rate**\n"
        "• Industry on Campus (IOC): Under the IHRD IOC scheme, campus lab units operate as real industrial production & servicing facilities where diploma students earn stipends while learning.\n"
        "• Top Recruiters & Industrial Partners: KELTRON, TCS Technical, V-GUARD, AGAPPE Diagnostics, NeST Digital, BPL Telecom, Lightner Power Control Pvt. Ltd., and Pilotsmith (India) Pvt. Ltd.\n"
        "• Placement Cell Contact: 0480-2720746 / 8547005080 | placement.mptmala@ihrd.ac.in"
    ),
    "industry": (
        "**Placements & Industry on Campus (IOC) — 92% Placement Rate**\n"
        "• Industry on Campus (IOC): Campus lab units operate as real industrial production & servicing facilities under the Earn-while-you-learn model.\n"
        "• Partners: KELTRON, TCS Technical, V-GUARD, AGAPPE Diagnostics, NeST Digital, BPL Telecom, Lightner Power Control Pvt. Ltd., and Pilotsmith (India) Pvt. Ltd."
    ),
    "activities": (
        "**Campus Clubs, Cells & Student Activities**\n"
        "• NSS (National Service Scheme) & Bhoomithrasena Club\n"
        "• Technical Club, IIC (Institution's Innovation Council) & Placement Cell\n"
        "• Sports and Arts, PTA, College Senate, Academic Council & IQAC\n"
        "• Student Welfare Cells: Women Grievance Cell, Anti Ragging Cell & Anti-Drug Cell"
    ),
    "notices": (
        "**Latest Notices & Campus Events (2026)**\n"
        "• Exam Notice: Timetable published for Diploma Examination November 2026 (Rev '19P) Semester 1 to 7 (Regular/Supplementary).\n"
        "• Admissions Notice: Admission Open for Academic Year 2026–27 (closing soon).\n"
        "• Recent Events: Online AI Workshop for Staff (Computer Dept: CT, CG & RPA) and World First Aid Day Awareness Program (Dept. of EEE)."
    ),
    "facilities": (
        "**Campus Facilities**\n"
        "• Modern classrooms and specialized engineering labs across all 6 departments (including IHRD Industry-on-Campus production units)\n"
        "• Extensive central library, seminar hall, auditorium, and campus canteen"
    ),
    "contact": (
        "**Contact & Location — KKMMPTC Kallettumkara**\n"
        "• Address: The Principal, K. Karunakaran Memorial Model Polytechnic College, Kallettumkara P.O., Thrissur District, Kerala – 680 683\n"
        "• Office Phone: 0480-2720746 | Mobile: +91 8547005080\n"
        "• Official Email: mptmala.ihrd@gmail.com | Legacy Email: mptmala@ihrd.ac.in\n"
        "• Placement Email: placement.mptmala@ihrd.ac.in\n"
        "• Office Hours: Monday – Saturday, 9:00 AM – 4:00 PM\n"
        "• Official Website: https://kkmmptc.com\n"
        "• Google Maps: https://maps.google.com/?q=KKMMPTC+Mala+Kallettumkara"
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


COLLEGE_INFO["ioc"] = COLLEGE_INFO["about"]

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

    if any(w in msg for w in ["date and time", "current time", "current date", "what time", "today's date"]):
        now_str = datetime.now().strftime("%A, %d %B %Y • %I:%M:%S %p")
        return f"**Current Date & Time**\n• {now_str}"

    if any(w in msg for w in ["notice", "exam", "timetable", "event", "workshop", "first aid", "circular"]):
        return COLLEGE_INFO["notices"]

    if any(w in msg for w in ["placement", "ioc", "industry", "keltron", "tcs", "v-guard", "agappe", "nest", "bpl", "recruiter", "stipend"]):
        return COLLEGE_INFO["placements"]

    if any(w in msg for w in ["biomedical", "bio-medical", "bio medical", "bm dept", "bm branch"]) or msg.strip() == "bm":
        return COLLEGE_INFO["dept_bm"]
    if any(w in msg for w in ["computer science and technology", "cg dept", "cg branch"]) or msg.strip() == "cg":
        return COLLEGE_INFO["dept_cg"]
    if any(w in msg for w in ["computer engineering", "ct dept", "ct branch"]) or msg.strip() == "ct":
        return COLLEGE_INFO["dept_ct"]
    if any(w in msg for w in ["electrical", "eee"]) or msg.strip() == "eee":
        return COLLEGE_INFO["dept_eee"]
    if any(w in msg for w in ["electronics engineering", "el dept", "el branch"]) or msg.strip() == "el":
        return COLLEGE_INFO["dept_el"]
    if any(w in msg for w in ["robotic", "robotics", "rpa", "uipath"]) or msg.strip() == "rpa":
        return COLLEGE_INFO["dept_rpa"]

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
        "Language Rule: Reply in the exact language/script used by the user — English, Malayalam (മലയാളം), or Manglish (Malayalam written in English letters). Keep facts 100% accurate to KKMMPTC Kallettumkara.\n"
        f"- About: {COLLEGE_INFO['about']}\n"
        f"- Courses: {COLLEGE_INFO['courses']}\n"
        f"- Admissions: {COLLEGE_INFO['admissions']}\n"
        f"- Principal & Staff: {COLLEGE_INFO['staff']}\n"
        f"- Placements & IOC: {COLLEGE_INFO['placements']}\n"
        f"- Scholarships: {COLLEGE_INFO['scholarships']}\n"
        f"- Clubs & Cells: {COLLEGE_INFO['activities']}\n"
        f"- Latest Notices & Events: {COLLEGE_INFO['notices']}\n"
        f"- Dept BM: {COLLEGE_INFO['dept_bm']}\n"
        f"- Dept CG: {COLLEGE_INFO['dept_cg']}\n"
        f"- Dept CT: {COLLEGE_INFO['dept_ct']}\n"
        f"- Dept EEE: {COLLEGE_INFO['dept_eee']}\n"
        f"- Dept EL: {COLLEGE_INFO['dept_el']}\n"
        f"- Dept RPA: {COLLEGE_INFO['dept_rpa']}\n"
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
    clean_hi = re.sub(r"[^a-zA-Z\s]", "", user_message.lower()).strip()
    if clean_hi in {"hi", "hello", "hey", "hello aura", "hi aura", "hey aura", "namaskaram"}:
        return jsonify({
            "reply": "Hello. I am AURA, your personal K. Karunakaran Memorial Model Polytechnic College campus companion. I am fully operational and ready to assist you with courses, admissions, staff, live notices, or student tools. How may I help you today?",
            "source": "Baymax Companion Mode"
        })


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



@app.route("/sync", methods=["POST", "GET"])
def sync_site():
    ok, msg = sync_kkmmptc_website()
    return jsonify({"ok": ok, "message": msg, "notices": COLLEGE_INFO["notices"]})

if __name__ == "__main__":
    sync_kkmmptc_website()
    app.run(host="0.0.0.0", port=5000, debug=True)
-- Arthy Learning Portfolio — Seed Data
-- Run: wrangler d1 execute arthy-db --file=seed.sql --remote

INSERT OR REPLACE INTO profile (id, name, grade, school, bio, level, total_xp, streak_days)
VALUES ('arthy', 'Arthy', 'ม.3 / Grade 9', '', 'กำลังสร้างอนาคต ทีละก้าว 🚀', 1, 0, 0);

-- Courses (verified working links as of 2025-2026)
INSERT OR REPLACE INTO courses (id, name, provider, subject, level, url, status, progress, weekly_hours, xp_value) VALUES
('c01','Pre-Algebra','Khan Academy','Math','Foundation','https://www.khanacademy.org/math/pre-algebra','in_progress',15,5,100),
('c02','Algebra I','Khan Academy','Math','Intermediate','https://www.khanacademy.org/math/algebra','not_started',0,4,150),
('c03','Statistics & Probability','Khan Academy','Math','Intermediate','https://www.khanacademy.org/math/statistics-probability','not_started',0,3,120),
('c04','CS50: Intro to Computer Science','Harvard / edX','Coding','Foundation','https://cs50.harvard.edu/x/','not_started',0,5,250),
('c05','Python for Everybody (Specialization)','Coursera / Univ. of Michigan','Coding','Beginner','https://www.coursera.org/specializations/python','not_started',0,4,200),
('c06','Responsive Web Design','freeCodeCamp','Coding','Beginner','https://www.freecodecamp.org/learn/2022/responsive-web-design/','not_started',0,3,150),
('c07','JavaScript Algorithms & Data Structures','freeCodeCamp','Coding','Intermediate','https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/','not_started',0,4,200),
('c08','Elements of AI','Univ. of Helsinki / Reaktor','AI','Foundation','https://www.elementsofai.com/','not_started',0,2,150),
('c09','Google Digital Marketing & E-commerce','Google / Coursera','Digital Skills','Beginner','https://www.coursera.org/professional-certificates/google-digital-marketing-ecommerce','not_started',0,3,150),
('c10','Duolingo English','Duolingo','English','Beginner','https://www.duolingo.com/','in_progress',10,2,50),
('c11','Writing & Communication','Coursera / Duke University','English','Foundation','https://www.coursera.org/learn/writing-english-university','not_started',0,2,100),
('c12','Introduction to Algorithms (6.006)','MIT OpenCourseWare','Coding','Advanced','https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/','not_started',0,5,300),
('c13','Math for Computer Science','MIT OpenCourseWare','Math','Advanced','https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/','not_started',0,4,250),
('c14','Personal Finance','Khan Academy','Life Skills','Foundation','https://www.khanacademy.org/college-careers-more/personal-finance','not_started',0,2,80),
('c15','Brilliant — Math Foundations','Brilliant','Math','Intermediate','https://brilliant.org/','not_started',0,3,150);

-- Roadmap goals
INSERT OR REPLACE INTO roadmap_goals (id, subject, title, level, description, status, order_index) VALUES
('r01','Math','Number Sense & Pre-Algebra','Foundation','Fractions, decimals, %, ratios, integers — master the core','active',1),
('r02','Math','Algebra & Equations','Intermediate','Solving equations, inequalities, systems, graphing','pending',2),
('r03','Math','Statistics & Probability','Intermediate','Data interpretation, mean/median/mode, probability','pending',3),
('r04','Math','Functions & Pre-Calculus','Advanced','Functions, trigonometry, limits — university STEM prep','pending',4),
('r05','English','Grammar Foundation','Foundation','Tenses, sentence structure, vocabulary 1,500+ words','active',1),
('r06','English','Academic Reading','Intermediate','Reading comprehension, inferencing, vocabulary in context','pending',2),
('r07','English','Academic Writing','Intermediate','Essay structure, argumentative writing, paraphrasing','pending',3),
('r08','English','IELTS/SAT Preparation','Advanced','Test strategies, timed practice, score 6.5+ IELTS','pending',4),
('r09','Coding','HTML & CSS Basics','Beginner','Build simple web pages, understand structure and styling','pending',1),
('r10','Coding','Python Fundamentals','Foundation','Variables, loops, functions, file I/O, problem solving','pending',2),
('r11','Coding','Data Structures','Intermediate','Lists, dicts, sorting algorithms, OOP basics','pending',3),
('r12','Coding','Personal Portfolio Website','Intermediate','Build + deploy a real website as portfolio evidence','pending',4),
('r13','AI','What is AI & ML','Foundation','Concepts, history, ethics, real-world applications','pending',1),
('r14','AI','Python for Data Analysis','Intermediate','Pandas, NumPy, Matplotlib — explore real datasets','pending',2),
('r15','Science','Physics Foundations','Foundation','Motion, forces, energy — core high school physics','active',1),
('r16','Life Skills','Financial Literacy','Foundation','Budgeting, saving, compound interest, investing basics','pending',1),
('r17','Communication','Public Speaking','Foundation','Structuring a talk, delivery, confidence on stage','pending',1);

-- Sample university targets
INSERT OR REPLACE INTO universities (id, name, country, faculty, required_exams, portfolio_notes, priority, target_year, notes) VALUES
('u01','จุฬาลงกรณ์มหาวิทยาลัย (CU)','Thailand','วิศวกรรมศาสตร์ คอมพิวเตอร์','TCAS GPAX, PAT1 Math, PAT3 Science','โครงงานวิทย์/coding, กิจกรรมนอกห้องเรียน','high',2028,'Top choice Thailand — ต้องการคณิต/วิทย์แข็งมาก'),
('u02','มหาวิทยาลัยมหิดล (MUIC)','Thailand','Information Technology / Engineering','IELTS 5.5+, MUIC Entrance Exam','Portfolio projects, English essay','high',2028,'International program — ต้องการอังกฤษดี'),
('u03','King Mongkut''s University of Technology (KMUTT)','Thailand','Computer Engineering / IT','TCAS, O-NET','Coding projects, competitions','medium',2028,'KMUTT CoE — strong engineering focus'),
('u04','National University of Singapore (NUS)','Singapore','Computing / Engineering','SAT 1450+, IELTS 6.5+ / A-level equivalent','Research projects, community work, strong portfolio','medium',2029,'Top Asia — requires exceptional profile + English'),
('u05','Nanyang Technological University (NTU)','Singapore','Computer Science / AI','SAT 1400+, IELTS 6.5+','AI/coding projects, leadership, competitions','medium',2029,'Strong AI/engineering focus');

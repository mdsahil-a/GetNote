-- =============================================================================
-- GetNote - Sample Seed Data (Step 3)
-- =============================================================================
-- Run this file AFTER schema.sql while connected to the `getnote` database:
--   psql -U postgres -d getnote -f backend/database/seed.sql
--
-- =============================================================================
-- TEST LOGIN CREDENTIALS (DOB values are bcrypt-hashed with 10 salt rounds)
-- =============================================================================
-- 1. Student (IT):
--      Registration Number : 22B81A1201
--      Date of Birth       : 2004-05-15
--      Branch              : IT
--      Role                : student
--
-- 2. Student (CSE):
--      Registration Number : 22B81A0502
--      Date of Birth       : 2004-08-22
--      Branch              : CSE
--      Role                : student
--
-- 3. Student (ECE):
--      Registration Number : 21B81A0410
--      Date of Birth       : 2003-11-03
--      Branch              : ECE
--      Role                : student
--
-- 4. Student (AI & DS):
--      Registration Number : 22B81A5408
--      Date of Birth       : 2004-02-19
--      Branch              : AI & DS
--      Role                : student
--
-- 5. Administrator:
--      Registration Number : ADMIN001
--      Date of Birth       : 1985-01-10
--      Branch              : IT
--      Role                : admin
--
-- Note: Seeded `pdfs` rows store valid sample PDF binary bytes directly in
-- PostgreSQL (`pdf_data` BYTEA) so preview and download work immediately out of the box.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Users (4 Students + 1 Admin)
-- -----------------------------------------------------------------------------
INSERT INTO users (
    id,
    register_number,
    date_of_birth_hash,
    branch,
    full_name,
    email,
    role,
    saved_document_ids
) VALUES
    (
        '11111111-1111-4111-8111-111111111101',
        '22B81A1201',
        '$2b$10$D2jWdvAamJ2ax9jjHIMb4uG0Cn2L389m.JkZllDisrlVzAihj92RW',
        'IT',
        'Aarav Sharma',
        'aarav.sharma@college.edu',
        'student',
        ARRAY[
            '33333333-3333-4333-8333-333333333301'::UUID,
            '33333333-3333-4333-8333-333333333304'::UUID
        ]
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        '22B81A0502',
        '$2b$10$SljT1b7su5YvOPFRRm77mOSUWWSMvwBkQZKTlf4HHlpJYaQD5BI.2',
        'CSE',
        'Priya Nair',
        'priya.nair@college.edu',
        'student',
        ARRAY[
            '33333333-3333-4333-8333-333333333305'::UUID
        ]
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        '21B81A0410',
        '$2b$10$5AIdFZ0Ri3PDQRB.m5eK2eYQv5bHaKBn0.JU9ZfCYRfXvYW4xrUCi',
        'ECE',
        'Karthik Reddy',
        'karthik.reddy@college.edu',
        'student',
        '{}'::UUID[]
    ),
    (
        '11111111-1111-4111-8111-111111111104',
        '22B81A5408',
        '$2b$10$svFzBxrUGL0k7YHzRaHJXuI3ij4I8eBKcXRRNFidCYxQuFUqBZVJa',
        'AI & DS',
        'Sneha Verma',
        'sneha.verma@college.edu',
        'student',
        '{}'::UUID[]
    ),
    (
        '11111111-1111-4111-8111-111111111199',
        'ADMIN001',
        '$2b$10$KeUMKZbF3wG4q2K2SdIm8.zxa3CvM96jCoVbvd6tr15tnlw98jshm',
        'IT',
        'Dr. Kavitha Rao',
        'kavitha.rao@college.edu',
        'admin',
        '{}'::UUID[]
    )
ON CONFLICT (register_number) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. PDFs Metadata & Sample PostgreSQL BYTEA Binary Content
-- -----------------------------------------------------------------------------
INSERT INTO pdfs (
    id,
    file_name,
    original_name,
    file_size,
    file_type,
    mime_type,
    pdf_data,
    uploaded_by
) VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        'R22_3rdYear_IT_Automata_Mid1_Oct2025.pdf',
        'R22_3rdYear_IT_Automata_Mid1_Oct2025.pdf',
        860160,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111199'
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        'R20_3rdYear_IT_Automata_Mid1_Sep2024.pdf',
        'R20_3rdYear_IT_Automata_Mid1_Sep2024.pdf',
        1153433,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111101'
    ),
    (
        '22222222-2222-4222-8222-222222222203',
        'R22_3rdYear_IT_Automata_Semester_Dec2024.pdf',
        'R22_3rdYear_IT_Automata_Semester_Dec2024.pdf',
        1468006,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111199'
    ),
    (
        '22222222-2222-4222-8222-222222222204',
        'R22_IT_Automata_Complete_Notes_Units1to5.pdf',
        'R22_IT_Automata_Complete_Notes_Units1to5.pdf',
        4404019,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111199'
    ),
    (
        '22222222-2222-4222-8222-222222222205',
        'R22_3rdYear_CSE_OS_Mid1_Oct2025.pdf',
        'R22_3rdYear_CSE_OS_Mid1_Oct2025.pdf',
        942080,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111102'
    ),
    (
        '22222222-2222-4222-8222-222222222206',
        'R20_3rdYear_CSE_OS_Supplementary_Jul2024.pdf',
        'R20_3rdYear_CSE_OS_Supplementary_Jul2024.pdf',
        1258291,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111199'
    ),
    (
        '22222222-2222-4222-8222-222222222207',
        'R22_2ndYear_CSE_DSA_Complete_Notes.pdf',
        'R22_2ndYear_CSE_DSA_Complete_Notes.pdf',
        3355443,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111102'
    ),
    (
        '22222222-2222-4222-8222-222222222208',
        'R22_IT_DBMS_Lab_Manual_Solved.pdf',
        'R22_IT_DBMS_Lab_Manual_Solved.pdf',
        2621440,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111101'
    ),
    (
        '22222222-2222-4222-8222-222222222209',
        'R22_3rdYear_ECE_DSP_Mid2_Nov2024.pdf',
        'R22_3rdYear_ECE_DSP_Mid2_Nov2024.pdf',
        786432,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111103'
    ),
    (
        '22222222-2222-4222-8222-222222222210',
        'R22_AIDS_ML_QuestionBank_Solved.pdf',
        'R22_AIDS_ML_QuestionBank_Solved.pdf',
        2097152,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111104'
    ),
    (
        '22222222-2222-4222-8222-222222222211',
        'R22_2ndYear_IT_DBMS_UnitSummary_2025.pdf',
        'R22_2ndYear_IT_DBMS_UnitSummary_2025.pdf',
        1887436,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111101'
    ),
    (
        '22222222-2222-4222-8222-222222222212',
        'R22_3rdYear_IT_WebTech_Mid2_Pending.pdf',
        'R22_3rdYear_IT_WebTech_Mid2_Pending.pdf',
        655360,
        'application/pdf',
        'application/pdf',
        convert_to(E'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'LATIN1'),
        '11111111-1111-4111-8111-111111111101'
    )
ON CONFLICT (id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. Academic Documents (12 Published Resources)
-- -----------------------------------------------------------------------------
INSERT INTO documents (
    id,
    title,
    description,
    subject,
    subject_code,
    branch,
    semester,
    academic_year,
    resource_type,
    document_type,
    regulation,
    exam_month,
    pages,
    tags,
    pdf_id,
    uploaded_by,
    is_published,
    status,
    view_count,
    download_count
) VALUES
    (
        '33333333-3333-4333-8333-333333333301',
        'Automata & Compiler Design — Mid 1 (Set A)',
        'Official Mid-1 examination paper covering Finite Automata (DFA/NFA), Kleene Theorem, Pumping Lemma for regular languages, and Context-Free Grammars.',
        'Automata & Compiler Design',
        'IT501PC',
        'IT',
        5,
        '2025',
        'paper',
        'Mid 1',
        'R22',
        'Oct 2025',
        2,
        ARRAY['automata', 'dfa', 'nfa', 'regular expressions', 'cfg', 'mid 1', '3rd year', 'it'],
        '22222222-2222-4222-8222-222222222201',
        '11111111-1111-4111-8111-111111111199',
        TRUE,
        'approved',
        1180,
        412
    ),
    (
        '33333333-3333-4333-8333-333333333302',
        'Automata & Compiler Design — Mid 1 (2024)',
        'Previous year R20 Mid 1 paper for 3rd Year IT students with clear scan and complete two-part question breakdown.',
        'Automata & Compiler Design',
        'IT501PC',
        'IT',
        5,
        '2024',
        'paper',
        'Mid 1',
        'R20',
        'Sep 2024',
        3,
        ARRAY['automata', 'toc', 'dfa', 'mealy', 'moore', 'mid 1', 'r20', 'it'],
        '22222222-2222-4222-8222-222222222202',
        '11111111-1111-4111-8111-111111111101',
        TRUE,
        'approved',
        1940,
        689
    ),
    (
        '33333333-3333-4333-8333-333333333303',
        'Automata & Compiler Design — End Semester Exam',
        'Full 3-hour end-semester question paper covering Finite Automata, Pushdown Automata, Turing Machines, Parsing, and Code Optimization.',
        'Automata & Compiler Design',
        'IT501PC',
        'IT',
        5,
        '2024',
        'paper',
        'Semester',
        'R22',
        'Dec 2024',
        4,
        ARRAY['automata', 'compiler design', 'semester', 'turing machine', 'parsing', 'it'],
        '22222222-2222-4222-8222-222222222203',
        '11111111-1111-4111-8111-111111111199',
        TRUE,
        'approved',
        2150,
        845
    ),
    (
        '33333333-3333-4333-8333-333333333304',
        'Automata & Compiler Design — Complete Unit 1–5 PDF Notes',
        'Comprehensive faculty-curated PDF notes covering Units 1 to 5 with solved DFA minimization, LL(1) parsing tables, and intermediate code generation.',
        'Automata & Compiler Design',
        'IT501PC',
        'IT',
        5,
        '2025',
        'notes',
        'Lecture Notes',
        'R22',
        'Sep 2025',
        64,
        ARRAY['automata', 'notes', 'pdf', 'compiler design', 'unit 1', 'unit 5', 'it'],
        '22222222-2222-4222-8222-222222222204',
        '11111111-1111-4111-8111-111111111199',
        TRUE,
        'approved',
        3120,
        1240
    ),
    (
        '33333333-3333-4333-8333-333333333305',
        'Operating Systems — Mid 1 (Set B)',
        'R22 CSE 3rd Year Mid 1 paper covering OS structures, process states, CPU scheduling algorithms, and thread synchronization.',
        'Operating Systems',
        'CS501PC',
        'CSE',
        5,
        '2025',
        'paper',
        'Mid 1',
        'R22',
        'Oct 2025',
        2,
        ARRAY['operating systems', 'os', 'cse', 'r22', 'mid 1', 'scheduling', '3rd year'],
        '22222222-2222-4222-8222-222222222205',
        '11111111-1111-4111-8111-111111111102',
        TRUE,
        'approved',
        1520,
        530
    ),
    (
        '33333333-3333-4333-8333-333333333306',
        'Operating Systems — Supplementary Exam',
        'R20 supplementary end-semester paper covering deadlocks, banker algorithm, virtual memory paging, and disk scheduling.',
        'Operating Systems',
        'CS501PC',
        'CSE',
        5,
        '2024',
        'paper',
        'Supplementary',
        'R20',
        'Jul 2024',
        3,
        ARRAY['operating systems', 'supplementary', '2024', 'cse', 'r20', 'deadlock'],
        '22222222-2222-4222-8222-222222222206',
        '11111111-1111-4111-8111-111111111199',
        TRUE,
        'approved',
        980,
        348
    ),
    (
        '33333333-3333-4333-8333-333333333307',
        'Data Structures & Algorithms — Handwritten & Typed Notes',
        'Complete 2nd Year CSE DSA notes covering Linked Lists, Stacks, Queues, AVL Trees, Graphs, and Dynamic Programming.',
        'Data Structures & Algorithms',
        'CS301PC',
        'CSE',
        3,
        '2025',
        'notes',
        'Unit Summary',
        'R22',
        'Aug 2025',
        48,
        ARRAY['dsa', 'data structures', 'cse', '2nd year', 'notes', 'trees', 'graphs'],
        '22222222-2222-4222-8222-222222222207',
        '11111111-1111-4111-8111-111111111102',
        TRUE,
        'approved',
        2640,
        990
    ),
    (
        '33333333-3333-4333-8333-333333333308',
        'DBMS SQL & PL/SQL Lab Manual + Solved Queries PDF',
        '2nd Year IT DBMS notes and solved SQL/PL-SQL lab programs covering ER diagrams, normalization (1NF-BCNF), joins, and triggers.',
        'Database Management Systems',
        'IT404PC',
        'IT',
        4,
        '2024',
        'notes',
        'Lab Manual',
        'R22',
        'Jan 2024',
        36,
        ARRAY['dbms', 'sql', 'notes', '2nd year', 'it', 'normalization', 'lab manual'],
        '22222222-2222-4222-8222-222222222208',
        '11111111-1111-4111-8111-111111111101',
        TRUE,
        'approved',
        1870,
        742
    ),
    (
        '33333333-3333-4333-8333-333333333309',
        'Digital Signal Processing — Mid 2',
        '3rd Year ECE Mid 2 paper covering FFT, IIR Butterworth filters, FIR windowing techniques, and multirate DSP.',
        'Digital Signal Processing',
        'EC502PC',
        'ECE',
        5,
        '2024',
        'paper',
        'Mid 2',
        'R22',
        'Nov 2024',
        2,
        ARRAY['dsp', 'ece', 'mid 2', 'fft', 'filters', '3rd year'],
        '22222222-2222-4222-8222-222222222209',
        '11111111-1111-4111-8111-111111111103',
        TRUE,
        'approved',
        740,
        295
    ),
    (
        '33333333-3333-4333-8333-333333333310',
        'Machine Learning — Important Questions & Solved Answers PDF',
        '4th Year AI & DS Question Bank with solved numerical problems on Decision Trees, SVM, Naive Bayes, and Neural Networks.',
        'Machine Learning',
        'AD701PC',
        'AI & DS',
        7,
        '2025',
        'notes',
        'Question Bank',
        'R22',
        'Oct 2025',
        30,
        ARRAY['machine learning', 'ml', 'ai & ds', '4th year', 'question bank', 'notes'],
        '22222222-2222-4222-8222-222222222210',
        '11111111-1111-4111-8111-111111111104',
        TRUE,
        'approved',
        1350,
        512
    ),
    -- Additional IT resources
    (
        '33333333-3333-4333-8333-333333333311',
        'Database Management Systems — Unit 1–5 Quick Summary Notes',
        'Student-submitted 2nd year DBMS revision notes covering ER modeling, relational algebra, transactions, and concurrency control.',
        'Database Management Systems',
        'IT402PC',
        'IT',
        4,
        '2025',
        'notes',
        'Unit Summary',
        'R22',
        'Feb 2025',
        22,
        ARRAY['dbms', '2nd year', 'notes', 'it', 'transactions'],
        '22222222-2222-4222-8222-222222222211',
        '11111111-1111-4111-8111-111111111101',
        TRUE,
        'approved',
        0,
        0
    ),
    (
        '33333333-3333-4333-8333-333333333312',
        'Web Technologies — Mid 2 Question Paper',
        'Student-submitted 3rd year IT Web Technologies Mid 2 question paper covering Servlets, JSP, JDBC, and REST APIs.',
        'Web Technologies',
        'IT503PC',
        'IT',
        6,
        '2025',
        'paper',
        'Mid 2',
        'R22',
        'Mar 2025',
        2,
        ARRAY['web technologies', 'mid 2', 'it', '3rd year'],
        '22222222-2222-4222-8222-222222222212',
        '11111111-1111-4111-8111-111111111101',
        TRUE,
        'approved',
        0,
        0
    )
ON CONFLICT (id) DO NOTHING;

COMMIT;


document.getElementById('scanBtn').addEventListener('click', () => {
    const text = document.getElementById('textInput').value;
    const resultsDiv = document.getElementById('results');
    const threatList = document.getElementById('threatList');
    
    threatList.innerHTML = ''; // Clear previous results
    
    if (!text.trim()) {
        alert("Enter some text first.");
        return;
    }

    const threats = detectPII(text);

    if (threats.length > 0) {
        threats.forEach(threat => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${threat.type}:</strong> ${threat.value}`;
            threatList.appendChild(li);
        });
        resultsDiv.classList.remove('hidden');
    } else {
        const li = document.createElement('li');
        li.textContent = "No PII detected. Looks clean.";
        threatList.appendChild(li);
        resultsDiv.classList.remove('hidden');
    }
});

function detectPII(text) {
    let findings = [];

    // 1. Email Addresses
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    extractMatches(text, emailRegex, 'Email Address', findings);

    // 2. Indian Phone Numbers (+91 or 10 digits starting with 6-9)
    const phoneRegex = /(?:\+91[\-\s]?)?[6789]\d{9}/g;
    extractMatches(text, phoneRegex, 'Indian Phone Number', findings);

    // 3. PAN Card (Indian) - 5 Letters, 4 Digits, 1 Letter
    const panRegex = /[A-Z]{5}[0-9]{4}[A-Z]{1}/g;
    extractMatches(text, panRegex, 'PAN Card Number', findings);

    // 4. Aadhaar Card (Indian) - 12 digits, optional spaces
    const aadhaarRegex = /\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b/g;
    extractMatches(text, aadhaarRegex, 'Aadhaar Number', findings);

    // 5. Credit Card (13-16 digits) + Luhn Algorithm Verification
    const ccRegex = /\b(?:\d[ -]*?){13,16}\b/g;
    const potentialCCs = text.match(ccRegex) || [];
    potentialCCs.forEach(cc => {
        const cleanCC = cc.replace(/[\s-]/g, '');
        if (luhnCheck(cleanCC)) {
            findings.push({ type: 'Verified Credit Card', value: cleanCC });
        }
    });

    return findings;
}

function extractMatches(text, regex, type, array) {
    const matches = text.match(regex) || [];
    matches.forEach(match => array.push({ type: type, value: match }));
}

// The Luhn Algorithm: Mathematically verifies if a number sequence is a valid credit card
function luhnCheck(num) {
    let sum = 0;
    let isSecond = false;
    for (let i = num.length - 1; i >= 0; i--) {
        let d = parseInt(num[i], 10);
        if (isSecond) {
            d = d * 2;
            if (d > 9) d -= 9;
        }
        sum += d;
        isSecond = !isSecond;
    }
    return (sum % 10 == 0);
}
// Grab new DOM elements
const fileInput = document.getElementById('fileInput');
const uploadLabel = document.getElementById('uploadLabel');
const uploadZone = document.getElementById('uploadZone');
const loadingDiv = document.getElementById('loading');

// Handle File Selection
fileInput.addEventListener('change', handleFile);

// Handle Drag and Drop for desktop users
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});
uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});
uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        fileInput.files = e.dataTransfer.files;
        handleFile();
    }
});

async function handleFile() {
    const file = fileInput.files[0];
    if (!file) return;

    uploadLabel.innerHTML = `📄 Loaded: ${file.name}`;
    document.getElementById('textInput').value = ''; // Clear manual text
    loadingDiv.classList.remove('hidden');
    document.getElementById('results').classList.add('hidden');

    let extractedText = '';

    try {
        if (file.type === "text/plain") {
            extractedText = await file.text();
        } else if (file.type === "application/pdf") {
            extractedText = await extractTextFromPDF(file);
        } else {
            alert("Unsupported file type. Please upload a .txt or .pdf file.");
            loadingDiv.classList.add('hidden');
            return;
        }

        // Put the extracted text into the textarea so the user sees what was scanned
        document.getElementById('textInput').value = extractedText;
        loadingDiv.classList.add('hidden');
        
        // Optionally auto-scan after upload:
        // document.getElementById('scanBtn').click(); 

    } catch (error) {
        console.error("Error reading file:", error);
        alert("Failed to read the file.");
        loadingDiv.classList.add('hidden');
    }
}

// The PDF extraction engine
async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    // Loop through every page in the PDF
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n';
    }
    return fullText;
}

// (Keep your existing event listener for 'scanBtn' and the detectPII functions here below)
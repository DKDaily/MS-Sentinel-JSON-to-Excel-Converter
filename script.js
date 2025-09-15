let extractedData = [];

// Get references to elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('jsonFile');
const fileNameDisplay = document.getElementById('fileNameDisplay');
const message = document.getElementById('message');
const tableBody = document.getElementById('tableBody');
const themeToggleSwitch = document.getElementById('themeToggle'); // New: Use the switch

// --- Theme Toggle Logic ---
function applyTheme(theme) {
    document.body.classList.remove('light-mode', 'dark-mode');
    document.body.classList.add(theme);
    localStorage.setItem('theme', theme);
}

const savedTheme = localStorage.getItem('theme') || 'dark-mode';
applyTheme(savedTheme);

// Set the initial state of the switch based on the saved theme
themeToggleSwitch.checked = savedTheme === 'dark-mode';

// Use the 'change' event for the switch
themeToggleSwitch.addEventListener('change', () => {
    if (themeToggleSwitch.checked) {
        applyTheme('dark-mode');
    } else {
        applyTheme('light-mode');
    }
});


// --- File Handling Event Listeners ---
fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
        if (fileInput.files.length === 1) {
            fileNameDisplay.textContent = fileInput.files[0].name;
        } else {
            fileNameDisplay.textContent = `${fileInput.files.length} files selected`;
        }
    } else {
        fileNameDisplay.textContent = 'No file chosen';
    }
});

function handleDragOver(event) {
    event.preventDefault();
    dropZone.classList.add('dragover');
}

function handleDrop(event) {
    event.preventDefault();
    dropZone.classList.remove('dragover');

    const files = Array.from(event.dataTransfer.files);
    
    if (files.some(file => file.type !== "application/json")) {
        message.textContent = 'Please drop only valid JSON files.';
        fileNameDisplay.textContent = 'No file chosen';
        return;
    }

    if (files.length > 0) {
        if (files.length === 1) {
            fileNameDisplay.textContent = files[0].name;
        } else {
            fileNameDisplay.textContent = `${files.length} files selected`;
        }
        processFiles(files);
    } else {
        fileNameDisplay.textContent = 'No file chosen';
        message.textContent = 'No files were dropped.';
    }
}

function handleFileUpload() {
    const files = Array.from(fileInput.files);

    if (files.length === 0) {
        message.textContent = 'Please select or drop JSON file(s).';
        return;
    }
    
    processFiles(files);
}

function processFiles(files) {
    tableBody.innerHTML = '';
    message.textContent = '';
    extractedData = [];

    const filePromises = files.map(file => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const jsonContent = event.target.result;
                    const data = JSON.parse(jsonContent);
                    resolve(data);
                } catch (error) {
                    message.textContent += `Error parsing file: ${file.name}. Invalid JSON format.\n`;
                    console.error(`Error parsing file ${file.name}:`, error);
                    reject(error);
                }
            };
            reader.onerror = (error) => {
                message.textContent += `Failed to read file: ${file.name}.\n`;
                reject(error);
            };
            reader.readAsText(file);
        });
    });

    Promise.allSettled(filePromises)
        .then(results => {
            const allParsedData = results
                .filter(result => result.status === 'fulfilled')
                .map(result => result.value);
            
            if (allParsedData.length > 0) {
                parseAndDisplayData(allParsedData);
            } else {
                if (message.textContent === '') {
                    message.textContent = 'No valid JSON files were processed.';
                }
            }
        });
}

function parseAndDisplayData(dataArray) {
    extractedData = []; 

    function findAndExtract(obj) {
        if (typeof obj !== 'object' || obj === null) {
            return;
        }

        if (Array.isArray(obj)) {
            obj.forEach(item => findAndExtract(item));
        } else {
            if ('displayName' in obj && 'severity' in obj && 'enabled' in obj) {
                extractedData.push({
                    displayName: obj.displayName,
                    severity: obj.severity,
                    enabled: obj.enabled
                });
            }
            for (const key in obj) {
                if (Object.prototype.hasOwnProperty.call(obj, key)) {
                    findAndExtract(obj[key]);
                }
            }
        }
    }

    dataArray.forEach(data => findAndExtract(data));

    if (extractedData.length > 0) {
        extractedData.forEach((item, index) => {
            const row = tableBody.insertRow();
            
            const snoCell = row.insertCell(0);
            snoCell.textContent = index + 1;

            const cell1 = row.insertCell(1);
            const cell2 = row.insertCell(2);
            const cell3 = row.insertCell(3);

            cell1.textContent = item.displayName;
            cell2.textContent = item.severity;
            cell3.textContent = item.enabled;
        });
    } else {
        if (message.textContent === '') {
            message.textContent = 'No matching data found in the JSON file(s).';
        }
    }
}

function copyToClipboard() {
    if (extractedData.length === 0) {
        alert('No data to copy. Please parse a JSON file first.');
        return;
    }
    const headers = ["S.No", "Display Name", "Severity", "Enabled"];
    const csvRows = [
        headers.join('\t'),
        ...extractedData.map((item, index) => `${index + 1}\t${item.displayName}\t${item.severity}\t${item.enabled}`)
    ];
    const csvString = csvRows.join('\n');
    navigator.clipboard.writeText(csvString).then(() => {
        alert('Data copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy text: ', err);
        alert('Failed to copy data. Please try again.');
    });
}

function downloadCSV() {
    if (extractedData.length === 0) {
        alert('No data to download. Please parse a JSON file first.');
        return;
    }
    const headers = ["S.No", "Display Name", "Severity", "Enabled"];
    const csvRows = [
        headers.join(','),
        ...extractedData.map((item, index) => `${index + 1},"${item.displayName}","${item.severity}","${item.enabled}"`)
    ];
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'extracted_data.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    alert('File download initiated!');
}
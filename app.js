/* Contact Cleaner by SWC */
(function(){
  const inputEl = document.getElementById('input');
  const outputEl = document.getElementById('output');
  const countEl = document.getElementById('count');

  const countryEl = document.getElementById('country');
  const outputModeEl = document.getElementById('outputMode');

  const removeSpacesEl = document.getElementById('removeSpaces');
  const removeEmptyEl = document.getElementById('removeEmpty');
  const removeDuplicatesEl = document.getElementById('removeDuplicates');

  const cleanBtn = document.getElementById('cleanBtn');
  const copyBtn = document.getElementById('copyBtn');
  const csvBtn = document.getElementById('downloadCsvBtn');
  const xlsBtn = document.getElementById('downloadXlsBtn');
  const resetBtn = document.getElementById('resetBtn');

  function parseCountry(val){
    // Format COUNTRY|CC|lengths|Label
    const [code, dial, lens, label] = val.split('|');
    const allowed = lens.split(',').map(s => parseInt(s.trim(), 10)).filter(Boolean);
    return { code, dial, allowed, label };
  }

  function normaliseLine(raw, opts){
    // Find the first phone like token in the line
    // Strategy: strip all except digits and plus, then handle country
    let s = String(raw || '');

    if(opts.removeSpaces){
      // remove all unicode spaces
      s = s.replace(/\s+/g, ' ');
    }

    // Extract number parts, keep digits and plus
    let digits = s.replace(/[^0-9+]/g, '');

    // If starts with + then remove it for normalisation but mark international
    let hasPlus = digits.startsWith('+');
    if(hasPlus) digits = digits.slice(1);

    // If the string starts with country dial code, drop it for national processing
    if(digits.startsWith(opts.dial)){
      digits = digits.slice(opts.dial.length);
    }

    // Remove leading zeros commonly added before national numbers after country removal
    // but do not strip all zeros
    digits = digits.replace(/^0+/, '');

    // Now digits is national number candidate
    // Validate by length set for the chosen country if any provided
    if(opts.allowed && opts.allowed.length){
      if(!opts.allowed.includes(digits.length)){
        // If length invalid, keep as is but mark invalid to be filtered later
        return { valid:false, national:digits, international:opts.dial + digits };
      }
    }

    const national = digits;
    const international = opts.dial + digits;

    return { valid:true, national, international };
  }

  function clean(){
    const text = inputEl.value || '';
    const lines = text.split(/\r?\n/);

    const { dial, allowed } = parseCountry(countryEl.value);
    const mode = outputModeEl.value;

    const opts = {
      dial,
      allowed,
      removeSpaces: removeSpacesEl.checked
    };

    // Process lines
    let out = [];
    for(const line of lines){
      const t = line.trim();
      if(removeEmptyEl.checked && t === '') continue;

      const res = normaliseLine(t, opts);
      if(!res.valid){
        // Skip obviously broken rows when removeEmpty is on
        // If not removing empties we skip anyway since user wants clean output
        continue;
      }
      const value = mode === 'international' ? res.international : res.national;
      if(value){
        out.push(value);
      }
    }

    if(removeDuplicatesEl.checked){
      // Stable unique while preserving order
      const seen = new Set();
      out = out.filter(x => {
        if(seen.has(x)) return false;
        seen.add(x);
        return true;
      });
    }

    // Write output
    outputEl.value = out.join('\n');
    countEl.textContent = String(out.length);
  }

  function downloadBlob(filename, mime, data){
    const blob = new Blob([data], {type: mime});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function toCsvLines(lines){
    // One column called Phone
    const header = 'Phone';
    const rows = lines.map(v => '"' + v.replace(/"/g,'""') + '"');
    return [header].concat(rows).join('\r\n');
  }

  function toExcelHtml(lines){
    // Build a very small HTML table that Excel opens as XLS
    const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const rows = lines.map(v => '<tr><td>' + esc(v) + '</td></tr>').join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
      <table border="1"><thead><tr><th>Phone</th></tr></thead><tbody>${rows}</tbody></table>
    </body></html>`;
    return html;
  }

  cleanBtn.addEventListener('click', clean);

  copyBtn.addEventListener('click', () => {
    outputEl.select();
    document.execCommand('copy');
    copyBtn.textContent = 'Copied';
    setTimeout(() => copyBtn.textContent = 'Copy', 800);
  });

  csvBtn.addEventListener('click', () => {
    const lines = outputEl.value.split(/\r?\n/).filter(Boolean);
    const csv = toCsvLines(lines);
    downloadBlob('contacts.csv', 'text/csv;charset=utf-8', csv);
  });

  xlsBtn.addEventListener('click', () => {
    const lines = outputEl.value.split(/\r?\n/).filter(Boolean);
    const html = toExcelHtml(lines);
    downloadBlob('contacts.xls', 'application/vnd.ms-excel', html);
  });

  resetBtn.addEventListener('click', () => {
    inputEl.value = '';
    outputEl.value = '';
    countEl.textContent = '0';
  });

  // Live cleaning when options change
  [countryEl, outputModeEl, removeSpacesEl, removeEmptyEl, removeDuplicatesEl].forEach(el => {
    el.addEventListener('change', clean);
  });
})();
// Save as TXT
;(() => {
  const field = id => document.getElementById(id);
  const control = field('toolExtra');
  control.addEventListener('click', () => {
    const value = field('output').value;
    if (!value.trim()) return field('output').focus();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([value], {type: 'text/plain;charset=utf-8'}));
    a.download = 'contacts.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
})();

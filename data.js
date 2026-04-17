// ============================================================
// DATA.JS — Synthetic Laptop Dataset for Data Quality Audit
// ============================================================

const DATASET = (() => {
  // ---------- helpers ----------
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const randBetween = (lo, hi) => lo + Math.random() * (hi - lo);
  const roundTo = (n, d = 1) => +n.toFixed(d);

  // ---------- domain values ----------
  const companies = [
    'Dell', 'Dell', 'Dell', 'Dell',
    'HP', 'HP', 'HP', 'HP',
    'Lenovo', 'Lenovo', 'Lenovo', 'Lenovo', 'Lenovo',
    'Asus', 'Asus', 'Asus',
    'Acer', 'Acer', 'Acer',
    'Apple', 'Apple',
    'MSI', 'MSI',
    'Toshiba', 'Toshiba',
    'Samsung', 'Samsung',
    'Razer',
    'Google', 'Microsoft', 'Huawei', 'LG', 'Xiaomi',
    // intentional inconsistencies
    'Delll', 'H P', 'Lenovoo',
  ];

  const types = ['Notebook', 'Notebook', 'Notebook', 'Gaming', 'Gaming', 'Ultrabook', 'Ultrabook', '2 in 1 Convertible', 'Workstation', 'Netbook'];
  const oses = ['Windows 10', 'Windows 10', 'Windows 10', 'Windows 10', 'macOS', 'macOS', 'Linux', 'Windows 7', 'Chrome OS', 'No OS', 'Mac OS'];
  const cpuBrands = ['Intel Core i5', 'Intel Core i7', 'Intel Core i3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Intel Celeron', 'Intel Pentium'];
  const gpuBrands = ['Intel HD Graphics', 'Intel UHD Graphics', 'Nvidia GTX 1050', 'Nvidia GTX 1060', 'Nvidia GTX 1080', 'AMD Radeon 530', 'AMD Radeon RX 560', 'Nvidia MX150'];
  const ramValues = [2, 4, 4, 4, 8, 8, 8, 8, 8, 16, 16, 16, 32, 64];
  const screens = [11.6, 13.3, 14.0, 15.6, 15.6, 15.6, 17.3];

  // ---------- generate 1279 records ----------
  const records = [];
  for (let i = 0; i < 1279; i++) {
    const company = pick(companies);
    const type = pick(types);
    const ram = pick(ramValues);
    const screen = pick(screens);
    const os = pick(oses);
    const cpu = pick(cpuBrands);
    const gpu = pick(gpuBrands);
    const ips = Math.random() > 0.5 ? 'Yes' : 'No';
    const touchscreen = Math.random() > 0.8 ? 'Yes' : 'No';
    let weight = roundTo(randBetween(0.7, 4.5));
    let price = Math.round(randBetween(15000, 170000));

    // price correlates loosely with ram & type
    if (ram >= 16) price = Math.round(price * 1.3);
    if (type === 'Gaming') price = Math.round(price * 1.2);
    if (type === 'Netbook') price = Math.round(price * 0.4);
    if (type === 'Workstation') price = Math.round(price * 1.5);

    const ppi = Math.round(randBetween(100, 280));
    const ssd = pick([0, 0, 128, 256, 256, 256, 512, 512, 1000]);
    const hdd = pick([0, 0, 0, 500, 500, 1000, 1000, 2000]);

    records.push({
      id: i + 1,
      Company: company,
      TypeName: type,
      Ram: ram,
      Weight: weight,
      Price: price,
      ScreenSize: screen,
      CPU: cpu,
      GPU: gpu,
      OS: os,
      IPS: ips,
      Touchscreen: touchscreen,
      Ppi: ppi,
      SSD: ssd,
      HDD: hdd,
    });
  }

  // ---------- inject specific outliers ----------
  records[10].Ram = 1024;          // extreme RAM outlier
  records[55].Weight = 99;         // extreme weight outlier
  records[120].Price = 1;          // extreme low price

  // ---------- inject missing values (null) ----------
  const makeNull = (field, count) => {
    let done = 0;
    while (done < count) {
      const idx = Math.floor(Math.random() * 1279);
      if (records[idx][field] !== null) {
        records[idx][field] = null;
        done++;
      }
    }
  };
  makeNull('Ram', 40);
  makeNull('Weight', 31);
  makeNull('Price', 15);
  makeNull('Ppi', 22);
  makeNull('GPU', 10);
  makeNull('OS', 8);

  // ---------- inject exact duplicates ----------
  for (let d = 0; d < 8; d++) {
    const srcIdx = Math.floor(Math.random() * 1200);
    const dup = { ...records[srcIdx], id: 1280 + d, _duplicate: true };
    records.push(dup);
  }

  // ---------- near duplicate detection helper seed ----------
  // We'll mark 12 records as near-duplicates (slightly different weight/price)
  const nearDups = [];
  for (let n = 0; n < 12; n++) {
    const srcIdx = Math.floor(Math.random() * 1200);
    const nd = { ...records[srcIdx], id: 1290 + n, _nearDuplicate: true };
    nd.Price = nd.Price ? nd.Price + Math.floor(Math.random() * 500 - 250) : nd.Price;
    nd.Weight = nd.Weight ? roundTo(nd.Weight + (Math.random() * 0.2 - 0.1)) : nd.Weight;
    records.push(nd);
    nearDups.push(nd.id);
  }

  return records;
})();

// Pre-computed audit metrics
const AUDIT = (() => {
  const total = DATASET.length;
  const columns = ['Company', 'TypeName', 'Ram', 'Weight', 'Price', 'ScreenSize', 'CPU', 'GPU', 'OS', 'IPS', 'Touchscreen', 'Ppi', 'SSD', 'HDD'];

  // Missing
  const missingByCol = {};
  columns.forEach(c => {
    missingByCol[c] = DATASET.filter(r => r[c] === null || r[c] === undefined || r[c] === '').length;
  });
  const totalMissing = Object.values(missingByCol).reduce((a, b) => a + b, 0);

  // Duplicates
  const exactDups = DATASET.filter(r => r._duplicate).length;
  const nearDups = DATASET.filter(r => r._nearDuplicate).length;

  // Outliers
  const outliers = DATASET.filter(r => r.Ram === 1024 || r.Weight === 99 || r.Price === 1);

  // Inconsistent company names
  const inconsistentCompanies = DATASET.filter(r => ['Delll', 'H P', 'Lenovoo'].includes(r.Company));

  // Company distribution
  const companyDist = {};
  DATASET.forEach(r => {
    if (r.Company) companyDist[r.Company] = (companyDist[r.Company] || 0) + 1;
  });

  // OS distribution
  const osDist = {};
  DATASET.forEach(r => {
    if (r.OS) osDist[r.OS] = (osDist[r.OS] || 0) + 1;
  });

  // Type distribution
  const typeDist = {};
  DATASET.forEach(r => {
    if (r.TypeName) typeDist[r.TypeName] = (typeDist[r.TypeName] || 0) + 1;
  });

  // Prices for histogram
  const prices = DATASET.filter(r => r.Price !== null && r.Price !== 1).map(r => r.Price);
  const rams = DATASET.filter(r => r.Ram !== null && r.Ram !== 1024).map(r => r.Ram);
  const weights = DATASET.filter(r => r.Weight !== null && r.Weight !== 99).map(r => r.Weight);

  // CPU Brand distribution
  const cpuDist = {};
  DATASET.forEach(r => {
    if (r.CPU) {
      const brand = r.CPU.split(' ')[0]; // Extract 'Intel', 'AMD', etc.
      cpuDist[brand] = (cpuDist[brand] || 0) + 1;
    }
  });

  // Touchscreen distribution
  const touchDist = {};
  DATASET.forEach(r => {
    if (r.Touchscreen) touchDist[r.Touchscreen] = (touchDist[r.Touchscreen] || 0) + 1;
  });

  return {
    total,
    columns: columns.length,
    totalMissing,
    missingByCol,
    exactDups,
    nearDups,
    outlierCount: outliers.length,
    outliers,
    inconsistentCompanies,
    companyDist,
    osDist,
    typeDist,
    cpuDist,
    touchDist,
    prices,
    rams,
    weights,
  };
})();

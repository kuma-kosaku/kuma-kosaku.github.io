'use strict';
{
  const storageKey = 'kuma-kosaku_income';
  const monthCount = 12;
  let incomeRowId = 0;

  // --------------------------------------------------
  // メッセージ表示
  // --------------------------------------------------
  function setMessage(message) {
    document.getElementById('status').textContent = message;
  }

  // --------------------------------------------------
  // 新しいインカム欄を追加
  // --------------------------------------------------
  function createIncomeRow(savedData) {
    const row = document.createElement('tr');
    // 銘柄入力
    const nameCell = document.createElement('td');
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'income-name';
    nameInput.required = true;
    nameInput.setAttribute('aria-label', '銘柄');
    nameInput.value = savedData ? savedData.name : '';
    nameCell.appendChild(nameInput);
    row.appendChild(nameCell);
    // 保有金額入力
    const amountCell = document.createElement('td');
    const amountInput = document.createElement('input');
    amountInput.type = 'number';
    amountInput.className = 'income-amount';
    amountInput.min = '0';
    amountInput.step = '1';
    amountInput.required = true;
    amountInput.setAttribute('aria-label', '保有金額（円）');
    amountInput.value = savedData ? savedData.amount : '';
    amountCell.appendChild(amountInput);
    row.appendChild(amountCell);
    // 想定年利入力
    const rateCell = document.createElement('td');
    const rateInput = document.createElement('input');
    rateInput.type = 'number';
    rateInput.className = 'income-rate';
    rateInput.min = '0';
    rateInput.step = '0.01';
    rateInput.required = true;
    rateInput.setAttribute('aria-label', '想定年利（%）');
    rateInput.value = savedData ? savedData.rate : '';
    rateCell.appendChild(rateInput);
    row.appendChild(rateCell);
    // 口座種別入力
    const accountTypeCell = document.createElement('td');
    const accountOptions = document.createElement('div');
    accountOptions.className = 'account-options';
    const accountType = savedData ? savedData.accountType : 'tokutei';
    const accountGroupName = `income-account-${incomeRowId++}`;
    [
      { value: 'tokutei', label: '特定' },
      { value: 'nisa', label: 'NISA' }
    ].forEach(option => {
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.className = 'income-account-type';
      radio.name = accountGroupName;
      radio.value = option.value;
      radio.checked = accountType === option.value;
      const label = document.createElement('label');
      label.append(radio, option.label);
      accountOptions.appendChild(label);
    });
    accountTypeCell.appendChild(accountOptions);
    row.appendChild(accountTypeCell);
    // 受取月入力
    const monthCell = document.createElement('td');
    monthCell.className = 'month-cell';
    monthCell.colSpan = 12;
    const monthOptions = document.createElement('div');
    monthOptions.className = 'month-options';
    for (let startMonth = 1; startMonth <= monthCount; startMonth += 6) {
      const monthGroup = document.createElement('div');
      monthGroup.className = 'month-group';
      for (let month = startMonth; month < startMonth + 6; month++) {
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'income-month';
        checkbox.value = String(month);
        checkbox.checked = Boolean(savedData && savedData.months.includes(month));
        const label = document.createElement('label');
        label.appendChild(checkbox);
        label.append(`${month}月`);
        monthGroup.appendChild(label);
      }
      monthOptions.appendChild(monthGroup);
    }
    monthCell.appendChild(monthOptions);
    row.appendChild(monthCell);
    // 削除ボタン
    const deleteCell = document.createElement('td');
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => row.remove());
    deleteCell.appendChild(deleteButton);
    row.appendChild(deleteCell);

    document.querySelector('#incomeTable tbody').appendChild(row);
  }

  // --------------------------------------------------
  // インカム欄の読み取り
  // --------------------------------------------------
  function readIncomeRows() {
    const rows = [];
    let yearlyTotal = 0;
    for (const row of document.querySelectorAll('#incomeTable tbody tr')) {
      const name = row.querySelector('.income-name').value.trim();
      const amountInput = row.querySelector('.income-amount');
      const rateInput = row.querySelector('.income-rate');
      const accountType = row.querySelector('.income-account-type:checked').value;
      const months = Array.from(row.querySelectorAll('.income-month:checked'))
        .map(checkbox => Number(checkbox.value));

      if (!name) {
        row.querySelector('.income-name').setCustomValidity('銘柄を入力してください。');
        row.querySelector('.income-name').reportValidity();
        return null;
      }
      row.querySelector('.income-name').setCustomValidity('');
      if (!amountInput.checkValidity() || !rateInput.checkValidity()) {
        (amountInput.value && amountInput.checkValidity() ? rateInput : amountInput).reportValidity();
        return null;
      }
      if (months.length === 0) {
        setMessage(`${name}の受取月を1つ以上選択してください。`);
        return null;
      }

      const amount = Number(amountInput.value);
      const rate = Number(rateInput.value);
      const grossAnnualIncome = Math.round(amount * rate / 100);
      if (!Number.isSafeInteger(grossAnnualIncome)) {
        setMessage(`${name}の年間見込み額が大きすぎます。金額または年利を確認してください。`);
        return null;
      }
      const annualIncome = accountType === 'nisa'
        ? grossAnnualIncome
        : Math.round(grossAnnualIncome * 4 / 5);
      yearlyTotal += annualIncome;
      if (!Number.isSafeInteger(yearlyTotal)) {
        setMessage('年間合計額が大きすぎます。保有金額または年利を確認してください。');
        return null;
      }
      rows.push({ name, amount, rate, accountType, months, annualIncome });
    }
    return rows;
  }

  // --------------------------------------------------
  // 結果の表示
  // --------------------------------------------------
  function renderResult(rows) {
    const monthlyTotals = Array(monthCount).fill(0);
    const monthlyBreakdowns = Array.from({ length: monthCount }, () => []);
    let total = 0;

    rows.forEach(({ name, months, annualIncome }) => {
      const monthlyBase = Math.floor(annualIncome / months.length);
      const remainder = annualIncome % months.length;

      months.forEach((month, index) => {
        const amount = monthlyBase + (index < remainder ? 1 : 0);
        monthlyTotals[month - 1] += amount;
        monthlyBreakdowns[month - 1].push({ name, amount });
      });

      total += annualIncome;
    });

    const resultBody = document.getElementById('resultBody');
    resultBody.replaceChildren();

    monthlyTotals.forEach((amount, index) => {
      const row = document.createElement('tr');

      const monthCell = document.createElement('th');
      monthCell.scope = 'row';
      monthCell.textContent = `${index + 1}月`;

      const amountCell = document.createElement('td');
      amountCell.textContent = `${amount.toLocaleString()}円`;

      const breakdownCell = document.createElement('td');
      breakdownCell.className = 'result-breakdown';

      monthlyBreakdowns[index].forEach(({ name, amount: breakdownAmount }) => {
        const item = document.createElement('div');
        item.textContent = `${name}（${breakdownAmount.toLocaleString()}円）`;
        breakdownCell.appendChild(item);
      });

      row.append(monthCell, amountCell, breakdownCell);
      resultBody.appendChild(row);
    });

    document.getElementById('resultTotal').textContent =
      `${total.toLocaleString()}円`;
  }

  // --------------------------------------------------
  // シミュレーション実行
  // --------------------------------------------------
  function simulate() {
    setMessage('');
    const rows = readIncomeRows();
    if (!rows || rows.length === 0) {
      if (rows && rows.length === 0) {
        setMessage('銘柄を1件以上入力してください。');
      }
      return;
    }

    const saved = saveSettings(rows);
    renderResult(rows);
    if (saved) {
      setMessage('入力内容を保存し、年間の見込み額を計算しました。');
    }
  }

  // --------------------------------------------------
  // 入力情報の保存
  // --------------------------------------------------
  function saveSettings(rows) {
    const data = rows.map(({ name, amount, rate, accountType, months }) => ({
      name,
      amount,
      rate,
      accountType,
      months
    }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
      return true;
    } catch (error) {
      setMessage('入力内容をブラウザーに保存できませんでした。');
      console.error('income simulator: 入力内容をブラウザーに保存できませんでした。', error);
      return false;
    }
  }

  // --------------------------------------------------
  // 入力情報の復元
  // --------------------------------------------------
  function loadSettings() {
    let stored;
    try {
      const rawData = localStorage.getItem(storageKey);
      if (rawData === null) {
        createIncomeRow();
        return;
      }
      stored = JSON.parse(rawData);
    } catch (error) {
      createIncomeRow();
      setMessage('保存データを読み込めませんでした。');
      console.error('income simulator: 保存データを読み込めませんでした。', error);
      return;
    }

    if (!Array.isArray(stored) || stored.some(item =>
      !item || typeof item.name !== 'string' ||
      !Number.isFinite(Number(item.amount)) ||
      !Number.isFinite(Number(item.rate)) ||
      (item.accountType !== undefined &&
        !['tokutei', 'nisa'].includes(item.accountType)) ||
      !Array.isArray(item.months) ||
      item.months.some(month => !Number.isInteger(month) || month < 1 || month > monthCount)
    )) {
      createIncomeRow();
      setMessage('保存データの形式が正しくありません。入力を確認してください。');
      return;
    }

    if (stored.length === 0) {
      createIncomeRow();
      return;
    }
    stored.forEach(item => createIncomeRow({
      name: item.name,
      amount: item.amount,
      rate: item.rate,
      accountType: item.accountType || 'tokutei',
      months: item.months
    }));
  }

  document.getElementById('addIncomeRow').addEventListener('click', () => createIncomeRow());
  document.getElementById('simulate').addEventListener('click', simulate);
  loadSettings();
}

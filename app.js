document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();

  // Tab switching logic
  const navButtons = document.querySelectorAll('.nav-btn');
  const cards = document.querySelectorAll('.calculator-card');

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      navButtons.forEach(b => b.classList.remove('active'));
      cards.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const targetTab = btn.getAttribute('data-tab');
      document.getElementById(targetTab).classList.add('active');

      // Re-initialize Lucide Icons in case any content was refreshed
      lucide.createIcons();
    });
  });

  // ==========================================
  // 1. GENERAL CALCULATOR LOGIC
  // ==========================================
  const calcCurrent = document.getElementById('calc-current-val');
  const calcHistoryPreview = document.getElementById('calc-history-preview');
  const calcHistoryList = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  
  let currentInput = '0';
  let historyArray = JSON.parse(localStorage.getItem('calc_history') || '[]');

  function saveHistory() {
    localStorage.setItem('calc_history', JSON.stringify(historyArray));
    renderHistory();
  }

  function renderHistory() {
    calcHistoryList.innerHTML = '';
    if (historyArray.length === 0) {
      calcHistoryList.innerHTML = `<div style="text-align:center; color:var(--text-muted); font-size:0.85rem; padding-top:1rem;">기록이 없습니다.</div>`;
      return;
    }
    historyArray.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'history-item';
      div.innerHTML = `
        <div class="history-expr">${item.expr} =</div>
        <div class="history-result">${item.result}</div>
      `;
      div.addEventListener('click', () => {
        currentInput = item.result;
        calcCurrent.textContent = formatNumberString(currentInput);
        calcHistoryPreview.textContent = item.expr;
      });
      calcHistoryList.appendChild(div);
    });
  }

  clearHistoryBtn.addEventListener('click', () => {
    historyArray = [];
    saveHistory();
  });

  function formatNumberString(str) {
    if (str === 'Error' || str === 'NaN' || str === 'Infinity') return str;
    const parts = str.split('.');
    parts[0] = Number(parts[0]).toLocaleString('ko-KR');
    return parts.join('.');
  }

  // Basic expressions evaluator
  function safeEval(expression) {
    // Replace visual operator characters with JS operator equivalents
    let cleanExpr = expression.replace(/×/g, '*').replace(/÷/g, '/');
    try {
      // Evaluate using a safe Function constructor to avoid direct eval scope leak
      const result = new Function(`return (${cleanExpr})`)();
      if (isNaN(result) || !isFinite(result)) return 'Error';
      // Round to 10 decimal places to prevent floating point inaccuracies
      return Number(result.toFixed(10)).toString();
    } catch (e) {
      return 'Error';
    }
  }

  document.querySelectorAll('.calc-btn').forEach(button => {
    button.addEventListener('click', () => {
      const val = button.getAttribute('data-val');
      
      if (val === 'ac') {
        currentInput = '0';
        calcHistoryPreview.textContent = '';
        calcCurrent.textContent = '0';
      } else if (val === 'del') {
        if (currentInput.length > 1) {
          currentInput = currentInput.slice(0, -1);
        } else {
          currentInput = '0';
        }
        calcCurrent.textContent = formatNumberString(currentInput);
      } else if (val === 'sign') {
        if (currentInput !== '0' && currentInput !== 'Error') {
          if (currentInput.startsWith('-')) {
            currentInput = currentInput.slice(1);
          } else {
            currentInput = '-' + currentInput;
          }
          calcCurrent.textContent = formatNumberString(currentInput);
        }
      } else if (val === '=') {
        if (calcHistoryPreview.textContent.includes('=')) {
          // Already evaluated
          return;
        }
        const fullExpr = calcHistoryPreview.textContent + currentInput;
        const result = safeEval(fullExpr);
        
        if (result !== 'Error') {
          historyArray.unshift({ expr: fullExpr, result: result });
          if (historyArray.length > 30) historyArray.pop(); // limit size
          saveHistory();
          
          calcHistoryPreview.textContent = fullExpr + ' =';
          currentInput = result;
          calcCurrent.textContent = formatNumberString(result);
        } else {
          calcCurrent.textContent = 'Error';
        }
      } else if (['+', '-', '*', '/'].includes(val)) {
        let opSymbol = val === '*' ? '×' : val === '/' ? '÷' : val;
        
        // If an operation was just completed, use the result as the base for new operation
        if (calcHistoryPreview.textContent.includes('=')) {
          calcHistoryPreview.textContent = currentInput + ' ' + opSymbol + ' ';
          currentInput = '0';
        } else {
          calcHistoryPreview.textContent += currentInput + ' ' + opSymbol + ' ';
          currentInput = '0';
        }
        calcCurrent.textContent = '0';
      } else if (val === '%') {
        const num = parseFloat(currentInput);
        if (!isNaN(num)) {
          currentInput = (num / 100).toString();
          calcCurrent.textContent = formatNumberString(currentInput);
        }
      } else {
        // Numbers and dot
        if (currentInput === '0' && val !== '.') {
          currentInput = val;
        } else {
          if (val === '.' && currentInput.includes('.')) return; // Prevent double decimal
          currentInput += val;
        }
        calcCurrent.textContent = formatNumberString(currentInput);
      }
    });
  });

  renderHistory();


  // ==========================================
  // 2. BMI CALCULATOR LOGIC
  // ==========================================
  const bmiHeightInput = document.getElementById('bmi-height');
  const bmiWeightInput = document.getElementById('bmi-weight');
  const bmiGenderInput = document.getElementById('bmi-gender');
  const bmiAgeGroupInput = document.getElementById('bmi-age-group');
  const btnCalcBmi = document.getElementById('btn-calc-bmi');
  const bmiResult = document.getElementById('bmi-result');
  const bmiScoreVal = document.getElementById('bmi-score-val');
  const bmiVerdictTitle = document.getElementById('bmi-verdict-title');
  const bmiVerdictDesc = document.getElementById('bmi-verdict-desc');
  const bmiPointer = document.getElementById('bmi-pointer');

  btnCalcBmi.addEventListener('click', () => {
    const gender = bmiGenderInput.value;
    const ageGroup = bmiAgeGroupInput.value;
    const height = parseFloat(bmiHeightInput.value);
    const weight = parseFloat(bmiWeightInput.value);

    if (!height || !weight || height <= 0 || weight <= 0) {
      alert('올바른 신장과 체중을 입력해 주세요.');
      return;
    }

    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);
    const bmiFormatted = bmi.toFixed(1);

    // Default adult limits
    let limitUnder = 18.5;
    let limitNormal = 23.0;
    let limitOver = 25.0;
    let limitObese = 30.0;

    // Adjust diagnostic criteria based on Age Group
    if (ageGroup === 'senior') {
      // Seniors (65+) benefit from a slightly higher optimal BMI (22~27 is normal/healthy)
      limitUnder = 22.0;
      limitNormal = 27.0;
      limitOver = 30.0;
      limitObese = 35.0;
    } else if (ageGroup === 'child') {
      // Child/Teen simplified threshold (standard varies widely, so we adjust slightly and add disclaimer)
      limitUnder = 16.5;
      limitNormal = 22.0;
      limitOver = 25.0;
      limitObese = 28.0;
    }

    // Calculate pointer position based on adjusted limits
    let percentage = 0;
    if (bmi < limitUnder) {
      percentage = Math.max(5, ((bmi - 10) / (limitUnder - 10)) * 18.5);
    } else if (bmi < limitNormal) {
      percentage = 18.5 + ((bmi - limitUnder) / (limitNormal - limitUnder)) * 23;
    } else if (bmi < limitOver) {
      percentage = 41.5 + ((bmi - limitNormal) / (limitOver - limitNormal)) * 23;
    } else if (bmi < limitObese) {
      percentage = 64.5 + ((bmi - limitOver) / (limitObese - limitOver)) * 23;
    } else {
      percentage = 87.5 + Math.min(10, ((bmi - limitObese) / 10) * 12.5);
    }
    percentage = Math.max(0, Math.min(100, percentage));
    bmiPointer.style.left = `${percentage}%`;

    // Target ideal weight calculation
    // Ideal BMI target is typically 22.0 for adults/children, and 23.5 for seniors
    const targetBmi = ageGroup === 'senior' ? 23.5 : 22.0;
    const idealWeight = (targetBmi * heightInMeters * heightInMeters).toFixed(1);

    // Gender and Age tailored text advice
    const genderName = gender === 'male' ? '남성' : '여성';
    let verdictTitle = '';
    let verdictDesc = '';
    let colorGlow = 'var(--accent-emerald)';

    if (bmi < limitUnder) {
      verdictTitle = '저체중';
      colorGlow = 'var(--accent-cyan)';
      if (ageGroup === 'child') {
        verdictDesc = `성장기 ${genderName} 소아/청소년으로서 저체중 경향이 있습니다. 규칙적인 식사와 풍부한 영양소 섭취가 필요합니다.`;
      } else if (ageGroup === 'senior') {
        verdictDesc = `만 65세 이상 ${genderName} 어르신의 경우, 저체중은 근감소증 및 면역 저하 위험을 높일 수 있어 주의가 필요합니다. (적정 권장체중: 약 ${idealWeight}kg)`;
      } else {
        verdictDesc = `${genderName} 성인 기준 저체중 범위에 해당합니다. 균형 잡힌 식단과 근력 운동을 권장합니다. (적정 체중: 약 ${idealWeight}kg)`;
      }
    } else if (bmi < limitNormal) {
      verdictTitle = '정상 체중';
      colorGlow = 'var(--accent-emerald)';
      if (ageGroup === 'child') {
        verdictDesc = `성장 속도에 맞추어 아주 잘 자라고 있는 정상 체중 상태의 ${genderName} 어린이/청소년입니다!`;
      } else if (ageGroup === 'senior') {
        verdictDesc = `만 65세 이상 ${genderName} 어르신에게 가장 권장되는 건강한 체중 범위입니다. 근육량과 신체 활동을 지금처럼 유지해 주세요.`;
      } else {
        verdictDesc = `매우 건강하고 표준적인 체중 범위에 있는 ${genderName} 성인입니다! 양호한 건강 관리를 유지 중이십니다. (적정 체중: 약 ${idealWeight}kg)`;
      }
    } else if (bmi < limitOver) {
      verdictTitle = '과체중';
      colorGlow = 'var(--accent-amber)';
      if (ageGroup === 'child') {
        verdictDesc = `과체중 경향이 있는 ${genderName} 소아/청소년입니다. 인스턴트 식품 섭취를 줄이고 신체 활동을 늘릴 수 있도록 도와주세요.`;
      } else if (ageGroup === 'senior') {
        verdictDesc = `정상 범위를 살짝 벗어났으나, 시니어 연령대에서는 완만한 수준의 체중 유지가 오히려 관절 및 골밀도 보호에 도움을 줄 수 있습니다.`;
      } else {
        verdictDesc = `정상 표준을 초과한 ${genderName} 과체중 단계입니다. 정기적인 운동과 식습관 점검을 권장합니다. (적정 체중: 약 ${idealWeight}kg)`;
      }
    } else if (bmi < limitObese) {
      verdictTitle = '경도 비만';
      colorGlow = '#f97316';
      if (ageGroup === 'child') {
        verdictDesc = `소아 비만 위험이 있습니다. 무리한 굶기식 다이어트 보다는 생활 습관 교정 및 성장에 필요한 영양 배분이 중요합니다.`;
      } else if (ageGroup === 'senior') {
        verdictDesc = `시니어 기준 가벼운 비만 상태입니다. 성인병 예방을 위해 고혈압, 당뇨 등의 만성질환 모니터링을 권장합니다. (적정 권장체중: 약 ${idealWeight}kg)`;
      } else {
        verdictDesc = `${genderName} 성인 경도 비만 단계입니다. 혈관 건강과 대사 증후군 예방을 위해 점진적인 체중 조절이 필요합니다. (적정 체중: 약 ${idealWeight}kg)`;
      }
    } else {
      verdictTitle = '고도 비만';
      colorGlow = 'var(--accent-rose)';
      verdictDesc = `의학적 관리가 필요한 고도 비만 상태입니다. 합병증 예방을 위해 규칙적인 생활습관 정립 및 의료진의 상담을 권장합니다. (적정 체중: 약 ${idealWeight}kg)`;
    }

    // Gender specific tips appended
    if (ageGroup !== 'child') {
      if (gender === 'male') {
        verdictDesc += ' (남성의 경우 복부 비만율 및 내장 지방 수치도 함께 체크하는 것이 좋습니다.)';
      } else {
        verdictDesc += ' (여성의 경우 연령에 따른 기초 대사량 변화와 체지방률 비율을 균형 있게 조절해 주세요.)';
      }
    }

    bmiScoreVal.textContent = bmiFormatted;
    bmiScoreVal.style.color = colorGlow;
    bmiVerdictTitle.textContent = verdictTitle;
    bmiVerdictDesc.textContent = verdictDesc;

    bmiResult.classList.add('active');
  });


  // ==========================================
  // 3. DUTCH PAY CALCULATOR LOGIC
  // ==========================================
  const dutchTotalInput = document.getElementById('dutch-total');
  const dutchPeopleInput = document.getElementById('dutch-people');
  const dutchRoundSelect = document.getElementById('dutch-round');
  const btnCalcDutch = document.getElementById('btn-calc-dutch');
  const dutchResult = document.getElementById('dutch-result');
  const dutchPerPerson = document.getElementById('dutch-per-person');
  const dutchChange = document.getElementById('dutch-change');
  const dutchExact = document.getElementById('dutch-exact');

  btnCalcDutch.addEventListener('click', () => {
    const total = parseFloat(dutchTotalInput.value);
    const people = parseInt(dutchPeopleInput.value);
    const roundVal = parseInt(dutchRoundSelect.value);

    if (!total || !people || total <= 0 || people <= 0) {
      alert('금액과 인원수를 올바르게 입력해 주세요.');
      return;
    }

    const exactVal = total / people;
    let roundedVal = exactVal;

    if (roundVal > 1) {
      roundedVal = Math.floor(exactVal / roundVal) * roundVal;
    } else {
      roundedVal = Math.round(exactVal);
    }

    const leftover = total - (roundedVal * people);

    dutchPerPerson.textContent = roundedVal.toLocaleString('ko-KR');
    dutchChange.textContent = leftover.toLocaleString('ko-KR');
    dutchExact.textContent = exactVal.toLocaleString('ko-KR', { maximumFractionDigits: 1 });

    dutchResult.classList.add('active');
  });


  // ==========================================
  // 4. UNIT CONVERTER LOGIC
  // ==========================================
  const unitTabButtons = document.querySelectorAll('.unit-tab-btn');
  const valFrom = document.getElementById('unit-val-from');
  const valTo = document.getElementById('unit-val-to');
  const selectFrom = document.getElementById('unit-select-from');
  const selectTo = document.getElementById('unit-select-to');
  const labelFrom = document.getElementById('unit-label-from');
  const labelTo = document.getElementById('unit-label-to');
  const quickTips = document.getElementById('quick-convert-tips');

  // Define scale/convert factors relative to standard base units
  const unitsData = {
    area: {
      title: '넓이',
      base: 'sqm',
      options: [
        { value: 'pyung', label: '평 (Pyung)', ratio: 3.305785 },
        { value: 'sqm', label: '제곱미터 (㎡)', ratio: 1.0 },
        { value: 'sqft', label: '제곱피트 (ft²)', ratio: 0.092903 },
        { value: 'acre', label: '에이커 (ac)', ratio: 4046.856 }
      ],
      tip: '💡 **부동산 꿀팁**: 1평은 약 3.3㎡(정확히 3.305785㎡)입니다. 반대로 ㎡에서 평을 구할 때는 ㎡ 수치에 **0.3025**를 곱하시면 간편하게 아파트 평수를 계산할 수 있습니다.'
    },
    length: {
      title: '길이',
      base: 'm',
      options: [
        { value: 'cm', label: '센티미터 (cm)', ratio: 0.01 },
        { value: 'm', label: '미터 (m)', ratio: 1.0 },
        { value: 'km', label: '킬로미터 (km)', ratio: 1000.0 },
        { value: 'in', label: '인치 (in)', ratio: 0.0254 },
        { value: 'ft', label: '피트 (ft)', ratio: 0.3048 },
        { value: 'yd', label: '야드 (yd)', ratio: 0.9144 }
      ],
      tip: '💡 **길이 꿀팁**: 1인치는 2.54cm이고, 1피트는 12인치(약 30.48cm)입니다. 1야드는 대략 91.4cm에 해당합니다.'
    },
    weight: {
      title: '무게',
      base: 'g',
      options: [
        { value: 'g', label: '그램 (g)', ratio: 1.0 },
        { value: 'kg', label: '킬로그램 (kg)', ratio: 1000.0 },
        { value: 'lb', label: '파운드 (lb)', ratio: 453.59237 },
        { value: 'oz', label: '온스 (oz)', ratio: 28.349523 },
        { value: 'geun', label: '근 (Geun - 600g)', ratio: 600.0 }
      ],
      tip: '💡 **생활 꿀팁**: 고기 살 때 많이 쓰이는 한국의 1근은 보통 **600g** 기준입니다. (야채는 약 400g이지만 마트/정육점에서는 600g을 흔히 씁니다)'
    },
    temp: {
      title: '온도',
      options: [
        { value: 'C', label: '섭씨 (°C)' },
        { value: 'F', label: '화씨 (°F)' },
        { value: 'K', label: '절대온도 (K)' }
      ],
      tip: '💡 **온도 꿀팁**: 물의 어는점은 섭씨 0도(화씨 32도), 끓는점은 섭씨 100도(화씨 212도)입니다. 화씨를 섭씨로 바꾸려면 `(F - 32) * 5/9` 공식을 적용합니다.'
    }
  };

  let currentCategory = 'area';

  function populateUnitDropdowns() {
    const categoryData = unitsData[currentCategory];
    selectFrom.innerHTML = '';
    selectTo.innerHTML = '';
    
    categoryData.options.forEach(opt => {
      const option1 = new Option(opt.label, opt.value);
      const option2 = new Option(opt.label, opt.value);
      selectFrom.add(option1);
      selectTo.add(option2);
    });

    // Default select pairings
    if (currentCategory === 'area') {
      selectFrom.value = 'pyung';
      selectTo.value = 'sqm';
    } else {
      selectFrom.selectedIndex = 0;
      selectTo.selectedIndex = Math.min(1, categoryData.options.length - 1);
    }
    
    quickTips.innerHTML = categoryData.tip;
    updateLabels();
    convert('from');
  }

  function updateLabels() {
    labelFrom.textContent = selectFrom.options[selectFrom.selectedIndex]?.text || '';
    labelTo.textContent = selectTo.options[selectTo.selectedIndex]?.text || '';
  }

  function convert(direction) {
    const valFromNum = parseFloat(valFrom.value);
    const valToNum = parseFloat(valTo.value);

    if (direction === 'from') {
      if (isNaN(valFromNum)) {
        valTo.value = '';
        return;
      }
      valTo.value = performConversion(valFromNum, selectFrom.value, selectTo.value);
    } else {
      if (isNaN(valToNum)) {
        valFrom.value = '';
        return;
      }
      valFrom.value = performConversion(valToNum, selectTo.value, selectFrom.value);
    }
  }

  function performConversion(value, fromUnit, toUnit) {
    if (fromUnit === toUnit) return value;

    if (currentCategory === 'temp') {
      // Temperature conversion formula-based
      let celsius = 0;
      if (fromUnit === 'C') celsius = value;
      else if (fromUnit === 'F') celsius = (value - 32) * 5 / 9;
      else if (fromUnit === 'K') celsius = value - 273.15;

      let result = 0;
      if (toUnit === 'C') result = celsius;
      else if (toUnit === 'F') result = celsius * 9 / 5 + 32;
      else if (toUnit === 'K') result = celsius + 273.15;
      
      return parseFloat(result.toFixed(4));
    } else {
      // Ratio-based conversion
      const options = unitsData[currentCategory].options;
      const ratioFrom = options.find(o => o.value === fromUnit).ratio;
      const ratioTo = options.find(o => o.value === toUnit).ratio;
      
      // Convert to base, then to target
      const baseValue = value * ratioFrom;
      const targetValue = baseValue / ratioTo;
      
      // Keep up to 6 decimal digits, stripped of trailing zeros
      return parseFloat(targetValue.toFixed(6));
    }
  }

  // Event listeners for tabs
  unitTabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      unitTabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.getAttribute('data-unit-type');
      populateUnitDropdowns();
    });
  });

  // Bidirectional live updates
  valFrom.addEventListener('input', () => convert('from'));
  valTo.addEventListener('input', () => convert('to'));
  selectFrom.addEventListener('change', () => {
    updateLabels();
    convert('from');
  });
  selectTo.addEventListener('change', () => {
    updateLabels();
    convert('from');
  });

  // Initialize
  populateUnitDropdowns();
});

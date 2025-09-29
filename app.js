// Football Trading Tools Application
class FootballTradingApp {
    constructor() {
        this.currentTool = 'dashboard';
        this.timeDecayChart = null;
        this.currentMode = 'lay-first';
        this.selectedTeam = 'home';
        this.baseOdds = {
            homeWin: 2.50,
            draw: 3.20,
            awayWin: 2.80,
            over25: 1.95,
            btts: 1.85
        };
        this.initializeApp();
    }

    initializeApp() {
        this.setupNavigation();
        this.setupCalculators();
        this.setupSimulators();
        this.setupChecklists();
        this.initializeTimeDecayChart();
        this.updateMarketMatrix();
        this.setupModeToggles();
        this.resetOdds(); // Initialize odds display
    }

    // Navigation System
    setupNavigation() {
        const navItems = document.querySelectorAll('.nav-item');
        const toolCards = document.querySelectorAll('.tool-card');

        navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                const toolName = e.target.dataset.tool;
                this.showTool(toolName);
            });
        });

        toolCards.forEach(card => {
            card.addEventListener('click', (e) => {
                const toolName = e.target.dataset.tool || e.target.closest('.tool-card').dataset.tool;
                if (toolName) {
                    this.showTool(toolName);
                }
            });
        });
    }

    showTool(toolName) {
        document.querySelectorAll('.tool-section').forEach(section => {
            section.classList.remove('active');
        });

        const targetSection = document.getElementById(toolName);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        const navItem = document.querySelector(`[data-tool="${toolName}"]`);
        if (navItem) {
            navItem.classList.add('active');
        }

        this.currentTool = toolName;

        // Initialize specific tools
        if (toolName === 'green-book') {
            setTimeout(() => this.calculateOptimalRanges(), 100);
        } else if (toolName === 'liability') {
            setTimeout(() => this.calculateLiability(), 100);
        } else if (toolName === 'xg-calculator') {
            setTimeout(() => this.calculateXG(), 100);
        } else if (toolName === 'goal-market') {
            setTimeout(() => this.updateGoalMarket(), 100);
        } else if (toolName === 'time-decay') {
            setTimeout(() => this.updateTimeDecayChart(), 100);
        }
    }

    // Mode Toggles Setup
    setupModeToggles() {
        // Green Book Mode Toggle
        const modeButtons = document.querySelectorAll('.mode-btn');
        modeButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mode = e.target.dataset.mode;
                this.switchMode(mode);
            });
        });

        // Team Toggle for Odds Movement
        const teamButtons = document.querySelectorAll('.team-btn');
        teamButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const team = e.target.dataset.team;
                this.switchTeam(team);
            });
        });
    }

    switchMode(mode) {
        this.currentMode = mode;
        
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const targetBtn = document.querySelector(`[data-mode="${mode}"]`);
        if (targetBtn) {
            targetBtn.classList.add('active');
        }

        document.querySelectorAll('.mode-section').forEach(section => {
            section.classList.remove('active');
        });
        const targetSection = document.getElementById(`${mode}-mode`);
        if (targetSection) {
            targetSection.classList.add('active');
        }
        
        // Trigger calculation after mode switch
        setTimeout(() => this.calculateOptimalRanges(), 100);
    }

    switchTeam(team) {
        this.selectedTeam = team;
        
        document.querySelectorAll('.team-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const targetBtn = document.querySelector(`[data-team="${team}"]`);
        if (targetBtn) {
            targetBtn.classList.add('active');
        }

        // Reset odds when switching teams to avoid confusion
        this.resetOdds();
    }

    // Calculator Functions
    setupCalculators() {
        // Green Book Calculator inputs - fixed event listeners
        const greenBookInputs = ['layOddsFirst', 'layStakeFirst', 'commissionLay', 
                                'backOddsFirst', 'backStakeFirst', 'commissionBack'];
        
        greenBookInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.addEventListener('input', () => {
                    clearTimeout(this.calcTimeout);
                    this.calcTimeout = setTimeout(() => this.calculateOptimalRanges(), 200);
                });
            }
        });

        // Liability Calculator inputs
        const layStakeInput = document.getElementById('layStake');
        const liabilityLayOddsInput = document.getElementById('liabilityLayOdds');

        [layStakeInput, liabilityLayOddsInput].forEach(input => {
            if (input) {
                input.addEventListener('input', () => {
                    clearTimeout(this.liabTimeout);
                    this.liabTimeout = setTimeout(() => this.calculateLiability(), 100);
                });
            }
        });

        // xG Calculator inputs
        const xgInputs = ['homeShotsXG', 'homeBigChances', 'homeBoxEntries', 
                         'awayShotsXG', 'awayBigChances', 'awayBoxEntries'];
        
        xgInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.addEventListener('input', () => {
                    clearTimeout(this.xgTimeout);
                    this.xgTimeout = setTimeout(() => this.calculateXG(), 100);
                });
            }
        });
    }

    calculateOptimalRanges() {
        const resultsEl = document.getElementById('greenBookResults');
        if (!resultsEl) return;

        if (this.currentMode === 'lay-first') {
            this.calculateLayFirstRanges();
        } else {
            this.calculateBackFirstRanges();
        }
    }

    calculateLayFirstRanges() {
        const layOddsEl = document.getElementById('layOddsFirst');
        const layStakeEl = document.getElementById('layStakeFirst');
        const commissionEl = document.getElementById('commissionLay');
        const resultsEl = document.getElementById('greenBookResults');

        if (!layOddsEl || !layStakeEl || !commissionEl || !resultsEl) {
            console.log('Missing elements for lay first calculation');
            return;
        }

        const layOdds = parseFloat(layOddsEl.value) || 0;
        const layStake = parseFloat(layStakeEl.value) || 0;
        const commission = parseFloat(commissionEl.value) || 2;

        console.log('Lay first inputs:', { layOdds, layStake, commission });

        if (layOdds <= 1 || layStake <= 0) {
            resultsEl.innerHTML = '<div class="result-item"><span class="result-label">Enter valid lay odds and stake to calculate ranges</span></div>';
            return;
        }

        const liability = layStake * (layOdds - 1);
        const commissionMultiplier = 1 + (commission / 100);
        
        // Calculate optimal back odds ranges for different profit margins
        const profitMargins = [10, 15, 20, 25];
        let rangesHtml = '<h4>Optimal Back Odds Ranges (Lay First Mode)</h4>';

        profitMargins.forEach(margin => {
            const targetProfit = liability * (margin / 100);
            const requiredBackReturn = liability + targetProfit;
            const adjustedForCommission = requiredBackReturn * commissionMultiplier;
            const minBackOdds = adjustedForCommission / layStake;
            
            const profitColor = margin >= 20 ? 'profit' : margin >= 15 ? 'warning' : 'result-value';
            
            rangesHtml += `
                <div class="range-display range-profitable">
                    <div class="result-item">
                        <span class="result-label">${margin}% Profit Margin:</span>
                        <span class="result-value ${profitColor}">Back at ${minBackOdds.toFixed(2)}+ odds</span>
                    </div>
                </div>
            `;
        });

        // Add summary
        const bestRange = liability * 1.15 * commissionMultiplier / layStake;
        rangesHtml += `
            <div class="result-item">
                <span class="result-label">Total Liability:</span>
                <span class="result-value warning">£${liability.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Lay Stake Required:</span>
                <span class="result-value">£${layStake.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Recommended Back Range:</span>
                <span class="result-value profit">${bestRange.toFixed(2)} - ${(bestRange + 0.5).toFixed(2)}</span>
            </div>
        `;

        resultsEl.innerHTML = rangesHtml;
    }

    calculateBackFirstRanges() {
        const backOddsEl = document.getElementById('backOddsFirst');
        const backStakeEl = document.getElementById('backStakeFirst');
        const commissionEl = document.getElementById('commissionBack');
        const resultsEl = document.getElementById('greenBookResults');

        if (!backOddsEl || !backStakeEl || !commissionEl || !resultsEl) {
            console.log('Missing elements for back first calculation');
            return;
        }

        const backOdds = parseFloat(backOddsEl.value) || 0;
        const backStake = parseFloat(backStakeEl.value) || 0;
        const commission = parseFloat(commissionEl.value) || 2;

        console.log('Back first inputs:', { backOdds, backStake, commission });

        if (backOdds <= 1 || backStake <= 0) {
            resultsEl.innerHTML = '<div class="result-item"><span class="result-label">Enter valid back odds and stake to calculate ranges</span></div>';
            return;
        }

        const backReturn = backStake * backOdds;
        const commissionMultiplier = 1 - (commission / 100); // Commission reduces returns
        
        // Calculate optimal lay odds ranges for different profit margins
        const profitMargins = [10, 15, 20, 25];
        let rangesHtml = '<h4>Optimal Lay Odds Ranges (Back First Mode)</h4>';

        profitMargins.forEach(margin => {
            const targetProfit = backStake * (margin / 100);
            const maxLoss = backStake - targetProfit;
            const maxLayOdds = (backReturn * commissionMultiplier) / maxLoss;
            
            const profitColor = margin >= 20 ? 'profit' : margin >= 15 ? 'warning' : 'result-value';
            
            if (maxLayOdds > 1) {
                rangesHtml += `
                    <div class="range-display range-profitable">
                        <div class="result-item">
                            <span class="result-label">${margin}% Profit Margin:</span>
                            <span class="result-value ${profitColor}">Lay at ${maxLayOdds.toFixed(2)}- odds</span>
                        </div>
                    </div>
                `;
            }
        });

        // Add summary
        const bestRange = (backReturn * commissionMultiplier) / (backStake * 0.85);
        rangesHtml += `
            <div class="result-item">
                <span class="result-label">Back Return:</span>
                <span class="result-value">£${backReturn.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Back Stake:</span>
                <span class="result-value">£${backStake.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Recommended Lay Range:</span>
                <span class="result-value profit">${Math.max(1.01, bestRange - 0.5).toFixed(2)} - ${bestRange.toFixed(2)}</span>
            </div>
        `;

        resultsEl.innerHTML = rangesHtml;
    }

    calculateLiability() {
        const layStakeEl = document.getElementById('layStake');
        const liabilityLayOddsEl = document.getElementById('liabilityLayOdds');
        const resultsEl = document.getElementById('liabilityResults');

        if (!layStakeEl || !liabilityLayOddsEl || !resultsEl) return;

        const layStake = parseFloat(layStakeEl.value) || 0;
        const layOdds = parseFloat(liabilityLayOddsEl.value) || 0;

        if (layStake <= 0 || layOdds <= 1) {
            resultsEl.innerHTML = '<div class="result-item"><span class="result-label">Enter valid values to calculate</span></div>';
            return;
        }

        const liability = layStake * (layOdds - 1);
        const potentialProfit = layStake;
        const riskReward = (potentialProfit / liability) * 100;

        const resultsHtml = `
            <div class="result-item">
                <span class="result-label">Total Liability:</span>
                <span class="result-value warning">£${liability.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Potential Profit:</span>
                <span class="result-value profit">£${potentialProfit.toFixed(2)}</span>
            </div>
            <div class="result-item">
                <span class="result-label">Risk/Reward Ratio:</span>
                <span class="result-value">${riskReward.toFixed(2)}%</span>
            </div>
            <div class="result-item">
                <span class="result-label">Required Balance:</span>
                <span class="result-value">£${(liability + layStake).toFixed(2)}</span>
            </div>
        `;

        resultsEl.innerHTML = resultsHtml;
    }

    calculateXG() {
        const homeShotsEl = document.getElementById('homeShotsXG');
        const homeBigChancesEl = document.getElementById('homeBigChances');
        const homeBoxEntriesEl = document.getElementById('homeBoxEntries');
        const awayShotsEl = document.getElementById('awayShotsXG');
        const awayBigChancesEl = document.getElementById('awayBigChances');
        const awayBoxEntriesEl = document.getElementById('awayBoxEntries');
        const homeXGEl = document.getElementById('homeXG');
        const awayXGEl = document.getElementById('awayXG');
        const analysisEl = document.getElementById('xgAnalysis');

        if (!homeShotsEl || !homeXGEl || !awayXGEl || !analysisEl) return;

        const homeShots = parseFloat(homeShotsEl.value) || 0;
        const homeBigChances = parseFloat(homeBigChancesEl?.value) || 0;
        const homeBoxEntries = parseFloat(homeBoxEntriesEl?.value) || 0;

        const awayShots = parseFloat(awayShotsEl?.value) || 0;
        const awayBigChances = parseFloat(awayBigChancesEl?.value) || 0;
        const awayBoxEntries = parseFloat(awayBoxEntriesEl?.value) || 0;

        const homeXG = (homeShots * 0.1) + (homeBigChances * 0.4) + (homeBoxEntries * 0.05);
        const awayXG = (awayShots * 0.1) + (awayBigChances * 0.4) + (awayBoxEntries * 0.05);

        homeXGEl.textContent = homeXG.toFixed(2);
        awayXGEl.textContent = awayXG.toFixed(2);

        const totalXG = homeXG + awayXG;
        let analysis = '';

        if (totalXG > 3.0) {
            analysis = '<div class="signal-buy">High-scoring match expected. Consider Over 2.5 Goals.</div>';
        } else if (totalXG > 2.0) {
            analysis = '<div class="signal-neutral">Moderate goal expectation. Over 1.5 Goals may offer value.</div>';
        } else {
            analysis = '<div class="signal-sell">Low-scoring match likely. Under 2.5 Goals could be profitable.</div>';
        }

        if (Math.abs(homeXG - awayXG) < 0.5) {
            analysis += '<div class="signal-neutral">Evenly matched teams. BTTS could be a good option.</div>';
        }

        analysisEl.innerHTML = analysis;
    }

    // Simulator Functions
    setupSimulators() {
        // Goal Market Simulator
        const matchTimeSlider = document.getElementById('matchTime');
        const homeGoalsInput = document.getElementById('homeGoals');
        const awayGoalsInput = document.getElementById('awayGoals');

        [matchTimeSlider, homeGoalsInput, awayGoalsInput].forEach(input => {
            if (input) {
                input.addEventListener('input', () => this.updateGoalMarket());
            }
        });

        // Time Decay Simulator
        const entryTimeSlider = document.getElementById('entryTime');
        const decayScoreSelect = document.getElementById('decayScore');

        if (entryTimeSlider) {
            entryTimeSlider.addEventListener('input', () => this.updateTimeDecay());
        }
        if (decayScoreSelect) {
            decayScoreSelect.addEventListener('change', () => this.updateTimeDecayChart());
        }

        // Market Matrix
        const matchTypeSelect = document.getElementById('matchType');
        const leagueQualitySelect = document.getElementById('leagueQuality');

        if (matchTypeSelect) {
            matchTypeSelect.addEventListener('change', () => this.updateMarketMatrix());
        }
        if (leagueQualitySelect) {
            leagueQualitySelect.addEventListener('change', () => this.updateMarketMatrix());
        }

        // Initial updates
        this.updateGoalMarket();
        this.updateTimeDecay();
    }

    updateGoalMarket() {
        const matchTimeEl = document.getElementById('matchTime');
        const homeGoalsEl = document.getElementById('homeGoals');
        const awayGoalsEl = document.getElementById('awayGoals');
        const timeDisplayEl = document.getElementById('timeDisplay');
        const scoreDisplayEl = document.getElementById('scoreDisplay');
        const tradeableMarketsEl = document.getElementById('tradeableMarkets');
        const tradingOpportunitiesEl = document.getElementById('tradingOpportunities');

        if (!matchTimeEl || !homeGoalsEl || !awayGoalsEl) return;

        const matchTime = parseInt(matchTimeEl.value);
        const homeGoals = parseInt(homeGoalsEl.value);
        const awayGoals = parseInt(awayGoalsEl.value);
        const totalGoals = homeGoals + awayGoals;
        
        if (timeDisplayEl) timeDisplayEl.textContent = matchTime;
        if (scoreDisplayEl) scoreDisplayEl.textContent = `${homeGoals}-${awayGoals}`;

        // Score contexts from JSON data
        const scoreContexts = {
            "0-0": {
                "over_1_5": {"back_when": "1.30+", "lay_when": "1.10-", "tradeable": true},
                "over_2_5": {"back_when": "2.00+", "lay_when": "1.50-", "tradeable": true},
                "under_2_5": {"back_when": "1.80+", "lay_when": "1.30-", "tradeable": true}
            },
            "1-0": {
                "over_1_5": {"status": "ACHIEVED", "tradeable": false},
                "over_2_5": {"back_when": "1.80+", "lay_when": "1.30-", "tradeable": true},
                "under_2_5": {"back_when": "1.60+", "lay_when": "1.20-", "tradeable": true}
            },
            "1-1": {
                "over_1_5": {"status": "ACHIEVED", "tradeable": false},
                "under_1_5": {"status": "IMPOSSIBLE", "tradeable": false},
                "over_2_5": {"back_when": "1.70+", "lay_when": "1.25-", "tradeable": true},
                "under_2_5": {"back_when": "1.40+", "lay_when": "1.15-", "tradeable": true}
            },
            "2-0": {
                "over_1_5": {"status": "ACHIEVED", "tradeable": false},
                "over_2_5": {"status": "ACHIEVED", "tradeable": false},
                "under_1_5": {"status": "IMPOSSIBLE", "tradeable": false},
                "under_2_5": {"status": "IMPOSSIBLE", "tradeable": false},
                "over_3_5": {"back_when": "2.50+", "lay_when": "1.80-", "tradeable": true}
            }
        };

        const scoreKey = `${homeGoals}-${awayGoals}`;
        const context = scoreContexts[scoreKey] || scoreContexts["0-0"];

        let marketsHtml = '';
        let opportunitiesHtml = '<h3>Trading Opportunities</h3>';

        // Generate market cards based on current score
        if (totalGoals < 2) {
            // Over 1.5 market
            if (context.over_1_5) {
                if (context.over_1_5.tradeable) {
                    marketsHtml += `
                        <div class="market-card">
                            <h4>Over 1.5 Goals</h4>
                            <div class="optimal-range">
                                <div class="back-range">Back: ${context.over_1_5.back_when}</div>
                                <div class="lay-range">Lay: ${context.over_1_5.lay_when}</div>
                            </div>
                        </div>
                    `;
                } else {
                    marketsHtml += `
                        <div class="market-card ${context.over_1_5.status?.toLowerCase()}">
                            <h4>Over 1.5 Goals</h4>
                            <div class="market-status status-${context.over_1_5.status?.toLowerCase()}">${context.over_1_5.status}</div>
                        </div>
                    `;
                }
            }
        }

        if (totalGoals < 3) {
            // Over 2.5 market
            if (context.over_2_5) {
                if (context.over_2_5.tradeable) {
                    marketsHtml += `
                        <div class="market-card">
                            <h4>Over 2.5 Goals</h4>
                            <div class="optimal-range">
                                <div class="back-range">Back: ${context.over_2_5.back_when}</div>
                                <div class="lay-range">Lay: ${context.over_2_5.lay_when}</div>
                            </div>
                        </div>
                    `;
                } else {
                    marketsHtml += `
                        <div class="market-card ${context.over_2_5.status?.toLowerCase()}">
                            <h4>Over 2.5 Goals</h4>
                            <div class="market-status status-${context.over_2_5.status?.toLowerCase()}">${context.over_2_5.status}</div>
                        </div>
                    `;
                }
            }
        }

        if (totalGoals < 4 && context.over_3_5) {
            marketsHtml += `
                <div class="market-card">
                    <h4>Over 3.5 Goals</h4>
                    <div class="optimal-range">
                        <div class="back-range">Back: ${context.over_3_5.back_when}</div>
                        <div class="lay-range">Lay: ${context.over_3_5.lay_when}</div>
                    </div>
                </div>
            `;
        }

        // Trading opportunities based on score
        if (scoreKey === "0-0") {
            opportunitiesHtml += `
                <div class="opportunity-card">
                    <strong>Goalless Game Strategy:</strong><br>
                    Back Under 2.5 at 1.85+, time decay working in your favor.<br>
                    Consider Over 1.5 if attacking stats are strong.
                </div>
            `;
        } else if (scoreKey === "1-1") {
            opportunitiesHtml += `
                <div class="opportunity-card">
                    <strong>Goals Already Scored:</strong><br>
                    Over 2.5 may offer value if match remains open.<br>
                    Under 2.5 could be backed if game becomes cagey.
                </div>
            `;
        }

        if (tradeableMarketsEl) tradeableMarketsEl.innerHTML = marketsHtml;
        if (tradingOpportunitiesEl) tradingOpportunitiesEl.innerHTML = opportunitiesHtml;
    }

    initializeTimeDecayChart() {
        const ctx = document.getElementById('timeDecayChart');
        if (!ctx) return;

        this.timeDecayChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [0, 15, 30, 45, 60, 75],
                datasets: [{
                    label: 'Under 2.5 Goals',
                    data: [1.95, 1.90, 1.83, 1.74, 1.62, 1.45],
                    borderColor: '#EF4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: false
                }, {
                    label: 'Over 2.5 Goals', 
                    data: [2.20, 2.26, 2.35, 2.48, 2.68, 2.98],
                    borderColor: '#22C55E',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4,
                    fill: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: '#E5E7EB'
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Match Time (minutes)',
                            color: '#E5E7EB'
                        },
                        ticks: {
                            color: '#9CA3AF'
                        },
                        grid: {
                            color: '#2A2F3E'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Odds',
                            color: '#E5E7EB'
                        },
                        ticks: {
                            color: '#9CA3AF'
                        },
                        grid: {
                            color: '#2A2F3E'
                        }
                    }
                }
            }
        });
    }

    updateTimeDecayChart() {
        const decayScoreEl = document.getElementById('decayScore');
        if (!decayScoreEl || !this.timeDecayChart) return;

        const score = decayScoreEl.value;
        
        // Time decay data based on score context
        const decayData = {
            "0-0": {
                under_2_5: [1.95, 1.90, 1.83, 1.74, 1.62, 1.45],
                over_2_5: [2.20, 2.26, 2.35, 2.48, 2.68, 2.98]
            },
            "1-0": {
                under_2_5: [1.75, 1.68, 1.58, 1.45, 1.28, 1.12],
                over_2_5: [2.40, 2.52, 2.68, 2.89, 3.18, 3.58]
            },
            "1-1": {
                under_2_5: [1.65, 1.72, 1.82, 1.95, 2.12, 2.35],
                over_2_5: [2.60, 2.48, 2.32, 2.12, 1.88, 1.62]
            },
            "2-0": {
                under_3_5: [1.45, 1.38, 1.28, 1.16, 1.08, 1.03],
                over_3_5: [3.20, 3.45, 3.78, 4.25, 4.89, 5.85]
            }
        };

        const currentData = decayData[score] || decayData["0-0"];
        
        if (score === "2-0") {
            this.timeDecayChart.data.datasets[0].label = 'Under 3.5 Goals';
            this.timeDecayChart.data.datasets[0].data = currentData.under_3_5;
            this.timeDecayChart.data.datasets[1].label = 'Over 3.5 Goals';
            this.timeDecayChart.data.datasets[1].data = currentData.over_3_5;
        } else {
            this.timeDecayChart.data.datasets[0].label = 'Under 2.5 Goals';
            this.timeDecayChart.data.datasets[0].data = currentData.under_2_5;
            this.timeDecayChart.data.datasets[1].label = 'Over 2.5 Goals';
            this.timeDecayChart.data.datasets[1].data = currentData.over_2_5;
        }
        
        this.timeDecayChart.update();
        this.updateTimeDecay();
    }

    updateTimeDecay() {
        const entryTimeEl = document.getElementById('entryTime');
        const entryTimeDisplayEl = document.getElementById('entryTimeDisplay');
        const tradeOpportunityEl = document.getElementById('tradeOpportunityDetails');
        const decayScoreEl = document.getElementById('decayScore');

        if (!entryTimeEl || !entryTimeDisplayEl || !tradeOpportunityEl) return;

        const entryTime = parseInt(entryTimeEl.value);
        const score = decayScoreEl?.value || "0-0";
        entryTimeDisplayEl.textContent = entryTime;

        // Trading opportunities based on score and time
        const opportunities = {
            "0-0": {
                entry_odds: "1.85",
                exit_odds: "1.65", 
                profit: "£18.50",
                roi: "20.5%",
                reasoning: "Time decay favors under markets in goalless scenario",
                risk: "Exit if goal scored"
            },
            "1-0": {
                entry_odds: "1.75",
                exit_odds: "1.55",
                profit: "£22.30",
                roi: "18.8%",
                reasoning: "Under markets decay faster with only one goal scored",
                risk: "High risk if away team scores"
            },
            "1-1": {
                entry_odds: "2.60",
                exit_odds: "2.20",
                profit: "£16.67", 
                roi: "15.2%",
                reasoning: "Goals already scored, momentum for more",
                risk: "Time factor - exit by 75 minutes"
            },
            "2-0": {
                entry_odds: "3.20",
                exit_odds: "2.80",
                profit: "£12.50",
                roi: "12.8%",
                reasoning: "Over 3.5 becomes harder to achieve as time runs out",
                risk: "Low probability trade, high variance"
            }
        };

        const opportunity = opportunities[score] || opportunities["0-0"];
        
        const detailsHtml = `
            <div class="trade-details">
                <div class="trade-detail-item">
                    <span class="result-label">Entry Strategy:</span>
                    <span class="result-value">Back Under 2.5 at ${opportunity.entry_odds}</span>
                </div>
                <div class="trade-detail-item">
                    <span class="result-label">Exit Strategy:</span>
                    <span class="result-value">Lay at ${opportunity.exit_odds} after 15 minutes</span>
                </div>
                <div class="trade-detail-item">
                    <span class="result-label">Potential Profit:</span>
                    <span class="result-value profit">${opportunity.profit} (${opportunity.roi})</span>
                </div>
                <div class="trade-detail-item">
                    <span class="result-label">Risk Analysis:</span>
                    <span class="result-value warning">${opportunity.risk}</span>
                </div>
                <div class="trade-detail-item">
                    <span class="result-label">Reasoning:</span>
                    <span class="result-value">${opportunity.reasoning}</span>
                </div>
            </div>
        `;

        tradeOpportunityEl.innerHTML = detailsHtml;
    }

    // Stats Analysis with Reset/Generate - FIXED
    generateTradingSignals() {
        const signalsDisplayEl = document.getElementById('tradingSignalsDisplay');
        if (!signalsDisplayEl) return;

        const homeShotsEl = document.getElementById('homeShotsTarget');
        const awayShotsEl = document.getElementById('awayShotsTarget');
        const homePossessionEl = document.getElementById('homePossession');
        const awayPossessionEl = document.getElementById('awayPossession');
        const homeCornersEl = document.getElementById('homeCorners');
        const awayCornersEl = document.getElementById('awayCorners');
        const homeCardsEl = document.getElementById('homeCards');
        const awayCardsEl = document.getElementById('awayCards');

        const homeShots = parseInt(homeShotsEl?.value) || 0;
        const awayShots = parseInt(awayShotsEl?.value) || 0;
        const homePossession = parseInt(homePossessionEl?.value) || 0;
        const awayPossession = parseInt(awayPossessionEl?.value) || 0;
        const homeCorners = parseInt(homeCornersEl?.value) || 0;
        const awayCorners = parseInt(awayCornersEl?.value) || 0;
        const totalCards = parseInt(homeCardsEl?.value || 0) + parseInt(awayCardsEl?.value || 0);

        const signals = [];

        // Over 2.5 Goals Analysis
        const totalShots = homeShots + awayShots;
        const totalCorners = homeCorners + awayCorners;

        if (totalShots >= 12 && totalShots >= 6) {
            signals.push('<div class="signal-buy"><strong>STRONG BUY - Over 2.5 Goals</strong><br>High shot count indicates attacking intent</div>');
        } else if (totalShots >= 8) {
            signals.push('<div class="signal-neutral"><strong>CONSIDER - Over 2.5 Goals</strong><br>Moderate attacking stats</div>');
        } else if (totalShots < 6) {
            signals.push('<div class="signal-sell"><strong>BACK - Under 2.5 Goals</strong><br>Low shooting activity suggests tight game</div>');
        }

        // BTTS Analysis  
        if (homeShots >= 3 && awayShots >= 3 && homeCorners >= 3 && awayCorners >= 3) {
            signals.push('<div class="signal-buy"><strong>STRONG BUY - BTTS Yes</strong><br>Both teams creating chances</div>');
        } else if (homeShots >= 2 && awayShots >= 2) {
            signals.push('<div class="signal-neutral"><strong>CONSIDER - BTTS Yes</strong><br>Balanced attacking threat</div>');
        }

        // Cards/Discipline Analysis
        if (totalCards >= 4) {
            signals.push('<div class="signal-neutral"><strong>MONITOR - Bookings Market</strong><br>High card count, referee being strict</div>');
        }

        // Possession Analysis
        if (Math.abs(homePossession - awayPossession) < 10) {
            signals.push('<div class="signal-neutral"><strong>BALANCED GAME</strong><br>Even possession suggests close contest</div>');
        } else if (homePossession > 70) {
            signals.push('<div class="signal-buy"><strong>HOME DOMINANCE</strong><br>Consider home team markets</div>');
        } else if (awayPossession > 70) {
            signals.push('<div class="signal-buy"><strong>AWAY DOMINANCE</strong><br>Consider away team markets</div>');
        }

        if (signals.length === 0) {
            signals.push('<div class="signal-neutral">No strong signals detected from current statistics</div>');
        }

        signalsDisplayEl.innerHTML = signals.join('');
    }

    // FIXED Reset function
    resetStatsForm() {
        const inputs = ['homeShotsTarget', 'awayShotsTarget', 'homePossession', 'awayPossession', 
                       'homeCorners', 'awayCorners', 'homeCards', 'awayCards'];
        
        inputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.value = '';
            }
        });

        // FIXED: Clear the trading signals display
        const signalsDisplayEl = document.getElementById('tradingSignalsDisplay');
        if (signalsDisplayEl) {
            signalsDisplayEl.innerHTML = '<p class="no-signals">Click "Generate Signals" to analyze current match data</p>';
        }
    }

    // Checklist Management  
    setupChecklists() {
        const preTradeCheckboxes = document.querySelectorAll('#pre-trade input[type="checkbox"]');
        preTradeCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateProgress('preTradeProgress', 'preTradePercentage', preTradeCheckboxes));
        });

        const inPlayCheckboxes = document.querySelectorAll('#in-play input[type="checkbox"]');
        inPlayCheckboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateProgress('inPlayProgress', 'inPlayPercentage', inPlayCheckboxes));
        });
    }

    updateProgress(progressId, percentageId, checkboxes) {
        const totalItems = checkboxes.length;
        const checkedItems = Array.from(checkboxes).filter(cb => cb.checked).length;
        const percentage = (checkedItems / totalItems) * 100;

        const progressEl = document.getElementById(progressId);
        const percentageEl = document.getElementById(percentageId);

        if (progressEl) progressEl.style.width = `${percentage}%`;
        if (percentageEl) percentageEl.textContent = `${Math.round(percentage)}%`;
    }

    updateMarketMatrix() {
        const matchTypeEl = document.getElementById('matchType');
        const leagueQualityEl = document.getElementById('leagueQuality');

        if (!matchTypeEl || !leagueQualityEl) return;

        const matchType = matchTypeEl.value || 'attacking';
        const leagueQuality = leagueQualityEl.value || 'top';

        const matrix = {
            attacking: {
                over15: { suit: 'excellent', risk: 'low', liq: 'high' },
                over25: { suit: 'excellent', risk: 'medium', liq: 'high' },
                over35: { suit: 'good', risk: 'high', liq: 'medium' },
                btts: { suit: 'excellent', risk: 'medium', liq: 'high' }
            },
            defensive: {
                over15: { suit: 'fair', risk: 'medium', liq: 'high' },
                over25: { suit: 'poor', risk: 'high', liq: 'high' },
                over35: { suit: 'poor', risk: 'high', liq: 'low' },
                btts: { suit: 'fair', risk: 'high', liq: 'medium' }
            },
            mixed: {
                over15: { suit: 'good', risk: 'low', liq: 'high' },
                over25: { suit: 'good', risk: 'medium', liq: 'high' },
                over35: { suit: 'fair', risk: 'high', liq: 'medium' },
                btts: { suit: 'good', risk: 'medium', liq: 'high' }
            }
        };

        const currentMatrix = matrix[matchType];

        Object.keys(currentMatrix).forEach(market => {
            const suitEl = document.getElementById(`${market}Suit`);
            const riskEl = document.getElementById(`${market}Risk`);
            const liqEl = document.getElementById(`${market}Liq`);

            if (suitEl) {
                suitEl.textContent = currentMatrix[market].suit;
                suitEl.className = `suitability ${currentMatrix[market].suit}`;
            }
            if (riskEl) {
                riskEl.textContent = currentMatrix[market].risk;
                riskEl.className = `risk ${currentMatrix[market].risk}`;
            }
            if (liqEl) {
                liqEl.textContent = currentMatrix[market].liq;
                liqEl.className = `liquidity ${currentMatrix[market].liq}`;
            }
        });
    }

    // FIXED Dual Team Odds Movement Simulator
    simulateTeamEvent(eventType) {
        const marketReactions = {
            home: {
                goal: {
                    homeWin: -0.25,
                    draw: 0.35,
                    awayWin: 0.45,
                    over25: -0.20,
                    btts: -0.15
                },
                redcard: {
                    homeWin: 1.80,
                    draw: -0.15,
                    awayWin: -0.45,
                    over25: 0.25,
                    btts: 0.10
                },
                penalty: {
                    homeWin: -0.35,
                    draw: 0.25,
                    awayWin: 0.60,
                    over25: -0.15,
                    btts: -0.10
                }
            },
            away: {
                goal: {
                    homeWin: 0.40,
                    draw: 0.30,
                    awayWin: -0.30,
                    over25: -0.18,
                    btts: -0.12
                },
                redcard: {
                    homeWin: -0.40,
                    draw: -0.10,
                    awayWin: 1.60,
                    over25: 0.20,
                    btts: 0.08
                },
                penalty: {
                    homeWin: 0.50,
                    draw: 0.20,
                    awayWin: -0.40,
                    over25: -0.12,
                    btts: -0.08
                }
            }
        };

        const reactions = marketReactions[this.selectedTeam]?.[eventType];
        if (!reactions) {
            console.log('No reactions found for', this.selectedTeam, eventType);
            return;
        }

        let changes = {};
        
        Object.keys(reactions).forEach(market => {
            changes[market] = this.baseOdds[market] * (1 + reactions[market]);
        });

        console.log('Applying changes:', changes);

        // Update display
        Object.keys(changes).forEach(market => {
            const beforeElement = document.getElementById(`${market}Before`);
            const afterElement = document.getElementById(`${market}After`);
            const changeElement = document.getElementById(`${market}Change`);

            if (beforeElement && afterElement && changeElement) {
                const before = this.baseOdds[market];
                const after = changes[market];
                const changePercent = ((after - before) / before * 100);

                beforeElement.textContent = before.toFixed(2);
                afterElement.textContent = after.toFixed(2);
                changeElement.textContent = `${changePercent > 0 ? '+' : ''}${changePercent.toFixed(1)}%`;
                changeElement.className = changePercent > 0 ? 'change-positive' : 'change-negative';
            }
        });

        // Update base odds for subsequent calculations
        Object.keys(changes).forEach(market => {
            this.baseOdds[market] = changes[market];
        });
    }

    resetOdds() {
        this.baseOdds = {
            homeWin: 2.50,
            draw: 3.20,
            awayWin: 2.80,
            over25: 1.95,
            btts: 1.85
        };

        Object.keys(this.baseOdds).forEach(market => {
            const beforeElement = document.getElementById(`${market}Before`);
            const afterElement = document.getElementById(`${market}After`);
            const changeElement = document.getElementById(`${market}Change`);

            if (beforeElement && afterElement && changeElement) {
                beforeElement.textContent = this.baseOdds[market].toFixed(2);
                afterElement.textContent = this.baseOdds[market].toFixed(2);
                changeElement.textContent = '-';
                changeElement.className = '';
            }
        });
    }
}

// Global functions for HTML onclick handlers
function calculateOptimalRanges() {
    if (window.app) {
        window.app.calculateOptimalRanges();
    }
}

function calculateLiability() {
    if (window.app) {
        window.app.calculateLiability();
    }
}

function calculateXG() {
    if (window.app) {
        window.app.calculateXG();
    }
}

function generateTradingSignals() {
    if (window.app) {
        window.app.generateTradingSignals();
    }
}

function resetStatsForm() {
    if (window.app) {
        window.app.resetStatsForm();
    }
}

function simulateTeamEvent(eventType) {
    if (window.app) {
        window.app.simulateTeamEvent(eventType);
    }
}

function resetOdds() {
    if (window.app) {
        window.app.resetOdds();
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new FootballTradingApp();
});

// Utility functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-GB', {
        style: 'currency',
        currency: 'GBP',
        minimumFractionDigits: 2
    }).format(amount);
}

function formatPercentage(value) {
    return `${value.toFixed(2)}%`;
}
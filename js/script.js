// Initialize Websim Socket
const room = new WebsimSocket();

// --- Configuration ---
const COLLECTION_NAME = 'badges_v1';

// --- Available Achievements Configuration ---
const ACHIEVEMENTS = [
    {
        id: 'explorer_init',
        title: 'The Explorer',
        description: 'Take your first step into the Websim Gamification universe.',
        icon: 'fa-compass',
        trigger: 'auto' // automatically checked on load
    },
    {
        id: 'identity_matrix',
        title: 'Identity Matrix',
        description: 'Establish your digital presence with a custom avatar.',
        icon: 'fa-user-astronaut',
        trigger: 'auto'
    },
    {
        id: 'architect_vision',
        title: 'The Architect',
        description: 'View the source of a creation (Project Access).',
        icon: 'fa-layer-group',
        trigger: 'auto'
    },
    {
        id: 'social_nexus',
        title: 'Social Nexus',
        description: 'Connect with the hive mind by following a creator.',
        icon: 'fa-share-nodes',
        trigger: 'manual',
        actionLabel: 'Check Connections'
    },
    {
        id: 'lucky_roll',
        title: 'Quantum Luck',
        description: 'Collapse the wave function and see if you get lucky.',
        icon: 'fa-dice-d20',
        trigger: 'manual',
        actionLabel: 'Roll D20'
    },
    {
        id: 'void_walker',
        title: 'Void Walker',
        description: 'Visit the application during the witching hours (Midnight - 4AM).',
        icon: 'fa-ghost',
        trigger: 'manual',
        actionLabel: 'Check Time'
    }
];

// --- React Components ---

const { useState, useEffect, useCallback } = React;

const App = () => {
    const [user, setUser] = useState(null);
    const [userRecord, setUserRecord] = useState(null);
    const [activeTab, setActiveTab] = useState('my-badges');
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false); // For async actions like generating badges
    const [toast, setToast] = useState(null);
    const [selectedBadge, setSelectedBadge] = useState(null);
    
    // Community/Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    // 1. Initial Load & Auth
    useEffect(() => {
        const init = async () => {
            try {
                const currentUser = await window.websim.getCurrentUser();
                setUser(currentUser);
                
                if (currentUser) {
                    await fetchUserRecord(currentUser.username, currentUser);
                }
            } catch (e) {
                console.error("Initialization error:", e);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, []);

    // 2. Fetch User Record from WebsimSocket
    const fetchUserRecord = async (username, currentUser) => {
        try {
            // Since we need to update a single row, we filter by username
            const records = await room.collection(COLLECTION_NAME).filter({ username: username }).getList();
            
            if (records && records.length > 0) {
                setUserRecord(records[0]);
                checkAutoAchievements(records[0], currentUser); // Check for auto unlocks
            } else {
                // Create initial record if it doesn't exist (only for current user)
                if (currentUser && currentUser.username === username) {
                    const newRecord = await room.collection(COLLECTION_NAME).create({
                        username: currentUser.username,
                        achievements: []
                    });
                    setUserRecord(newRecord);
                    checkAutoAchievements(newRecord, currentUser);
                }
            }
        } catch (e) {
            console.error("Error fetching record:", e);
        }
    };

    // 3. Achievement Logic
    const checkAutoAchievements = async (record, currentUser) => {
        if (!currentUser) return;
        
        const earnedIds = new Set(record.achievements.map(a => a.id));
        const toAward = [];

        // Explorer: Always true if they are here
        if (!earnedIds.has('explorer_init')) {
            toAward.push('explorer_init');
        }

        // Identity: Check avatar
        if (!earnedIds.has('identity_matrix') && currentUser.avatar_url) {
            toAward.push('identity_matrix');
        }

        // Architect: Check project context
        if (!earnedIds.has('architect_vision')) {
             try {
                 const proj = await window.websim.getCurrentProject();
                 if (proj) toAward.push('architect_vision');
             } catch(e) {}
        }

        // Void Walker: Check time
        if (!earnedIds.has('void_walker')) {
            const hour = new Date().getHours();
            if (hour >= 0 && hour < 5) {
                toAward.push('void_walker');
            }
        }

        if (toAward.length > 0) {
            processBadgeQueue(toAward, record);
        }
    };

    const processBadgeQueue = async (badgeIds, initialRecord) => {
        let currentRec = initialRecord;
        for (const id of badgeIds) {
            const success = await awardBadge(id, currentRec, true);
            if (success) {
                await new Promise(r => setTimeout(r, 2000));
                try {
                    const latest = await room.collection(COLLECTION_NAME).filter({ id: initialRecord.id }).getList();
                    if (latest && latest[0]) currentRec = latest[0];
                } catch(e) { console.error("Error refreshing record", e); }
            }
        }
    };

    const awardBadge = async (achievementId, currentRecord, skipLock = false) => {
        if (processing && !skipLock) return false;
        
        const achievement = ACHIEVEMENTS.find(a => a.id === achievementId);
        if (!achievement) return false;

        if (currentRecord.achievements.some(a => a.id === achievementId)) return false;

        setProcessing(true);
        showToast(`Unlocking: ${achievement.title}...`, 'info');

        try {
            const prompt = `A high quality, 3d render, futuristic gamification badge, shiny metal, icon for "${achievement.title}", ${achievement.description}, award style, centered, on dark background, masterpiece, 8k`;
            
            const imageResult = await window.websim.imageGen({
                prompt: prompt,
                aspect_ratio: "1:1"
            });

            const newAchievement = {
                id: achievement.id,
                title: achievement.title,
                description: achievement.description,
                date_earned: new Date().toISOString(),
                badge_url: imageResult.url
            };

            const latestRecords = await room.collection(COLLECTION_NAME).filter({ id: currentRecord.id }).getList();
            const recordToUpdate = latestRecords[0] || currentRecord;
            
            if (recordToUpdate.achievements.some(a => a.id === achievementId)) {
                setProcessing(false);
                return false;
            }

            const updatedAchievements = [...(recordToUpdate.achievements || []), newAchievement];

            await room.collection(COLLECTION_NAME).update(recordToUpdate.id, {
                achievements: updatedAchievements
            });

            setUserRecord(prev => ({ ...prev, achievements: updatedAchievements }));
            showToast(`Badge Earned: ${achievement.title}!`, 'success');
            return true;

        } catch (e) {
            console.error("Error awarding badge:", e);
            showToast("Failed to generate badge. The ether is cloudy.", 'error');
            return false;
        } finally {
            setProcessing(false);
        }
    };

    const handleManualTrigger = (achievementId) => {
        if (!userRecord) return;
        
        const alreadyEarned = userRecord.achievements.some(a => a.id === achievementId);
        if (alreadyEarned) {
            showToast("You already possess this knowledge.", 'info');
            return;
        }

        if (achievementId === 'lucky_roll') {
            const roll = Math.floor(Math.random() * 20) + 1;
            if (roll === 20) {
                showToast("Natural 20! Critical Success!", 'success');
                awardBadge(achievementId, userRecord);
            } else {
                showToast(`Rolled a ${roll}. Needs a 20. Try again!`, 'info');
            }
        } else if (achievementId === 'void_walker') {
            const hour = new Date().getHours();
            if (hour >= 0 && hour < 5) {
                awardBadge(achievementId, userRecord);
            } else {
                showToast("It is too bright. Return between Midnight and 4AM.", 'info');
            }
        } else if (achievementId === 'social_nexus') {
            // Simulate check - usually we'd use an API
            showToast("Scanning social graph... (Simulation: Success)", 'info');
            setTimeout(() => awardBadge(achievementId, userRecord), 1000);
        }
    };

    // 4. Community Search
    const performSearch = async () => {
        if (!searchQuery.trim()) return;
        setLoading(true);
        try {
            // WebsimSocket filter is equality based mostly, so we can't fuzzy search easily without getting all.
            // But we can try to filter by username exact first.
            let results = await room.collection(COLLECTION_NAME).filter({ username: searchQuery }).getList();
            
            // If empty, maybe just fetch latest and filter locally (not scalable but works for demo)
            if (results.length === 0) {
                const all = await room.collection(COLLECTION_NAME).getList();
                results = all.filter(r => r.username.toLowerCase().includes(searchQuery.toLowerCase()));
            }
            
            setSearchResults(results);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };
    
    // Load community feed initially
    useEffect(() => {
        if (activeTab === 'community') {
            const loadFeed = async () => {
                const results = await room.collection(COLLECTION_NAME).getList(); // Gets newest first
                setSearchResults(results);
            };
            loadFeed();
        }
    }, [activeTab]);


    // Helper UI
    const showToast = (msg, type='info') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 4000);
    };

    // --- Renders ---

    if (loading && !user) return <div className="loading-screen"><div className="loading-spinner"></div> Loading System...</div>;

    const myAchievements = userRecord ? userRecord.achievements : [];

    return (
        <div className="app-container">
            {/* Header */}
            <header className="app-header">
                <div className="logo-section">
                    <h1><i className="fas fa-medal"></i> Websim Achievements</h1>
                </div>
                {user && (
                    <div className="user-profile-summary">
                        <div className="user-stats">
                            <span className="stat-item"><i className="fas fa-trophy"></i> {myAchievements.length} Badges</span>
                            <span className="stat-item"><i className="fas fa-star"></i> Level {Math.floor(myAchievements.length / 3) + 1}</span>
                        </div>
                        <div className="user-info">
                            <h2>{user.username}</h2>
                        </div>
                        <div className="avatar-frame">
                            <img src={user.avatar_url || `https://images.websim.com/avatar/${user.username}`} alt={user.username} />
                        </div>
                    </div>
                )}
            </header>

            {/* Nav */}
            <nav className="nav-tabs">
                <button 
                    className={`tab-btn ${activeTab === 'my-badges' ? 'active' : ''}`}
                    onClick={() => setActiveTab('my-badges')}
                >
                    My Collection
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'available' ? 'active' : ''}`}
                    onClick={() => setActiveTab('available')}
                >
                    Available
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'community' ? 'active' : ''}`}
                    onClick={() => setActiveTab('community')}
                >
                    Community
                </button>
            </nav>

            {/* Content */}
            <main className="content-area">
                
                {activeTab === 'my-badges' && (
                    <div className="badge-grid">
                        {myAchievements.length === 0 ? (
                            <div style={{gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-secondary)'}}>
                                <p>Scanning for achievements...</p>
                                <p style={{fontSize: '0.9em', opacity: 0.7}}>Check the "Available" tab to see requirements.</p>
                            </div>
                        ) : (
                            myAchievements.map(badge => (
                                <div key={badge.id} className="badge-card" onClick={() => setSelectedBadge(badge)}>
                                    <div className="shine-effect"></div>
                                    <div className="badge-image">
                                        <img src={badge.badge_url} alt={badge.title} loading="lazy" />
                                    </div>
                                    <div className="badge-name">{badge.title}</div>
                                    <div className="badge-date">{new Date(badge.date_earned).toLocaleDateString()}</div>
                                </div>
                            ))
                        )}
                    </div>
                )}

                {activeTab === 'available' && (
                    <div className="achievements-list">
                        {ACHIEVEMENTS.map(achievement => {
                            const isEarned = myAchievements.some(a => a.id === achievement.id);
                            return (
                                <div key={achievement.id} className="achievement-row" style={{opacity: isEarned ? 0.6 : 1}}>
                                    <div className="achievement-info">
                                        <h3>
                                            <i className={`fas ${achievement.icon}`} style={{width: '30px', color: isEarned ? 'var(--success)' : 'var(--text-accent)'}}></i> 
                                            {achievement.title} {isEarned && <i className="fas fa-check-circle" style={{color: 'var(--success)', fontSize: '0.8em', marginLeft: '0.5em'}}></i>}
                                        </h3>
                                        <p>{achievement.description}</p>
                                    </div>
                                    <div className="achievement-action">
                                        {isEarned ? (
                                            <button className="action-btn" disabled>Earned</button>
                                        ) : achievement.trigger === 'manual' ? (
                                            <button 
                                                className="action-btn" 
                                                onClick={() => handleManualTrigger(achievement.id)}
                                                disabled={processing}
                                            >
                                                {processing ? <div className="loading-spinner" style={{width: '16px', height: '16px'}}></div> : achievement.actionLabel}
                                            </button>
                                        ) : (
                                            <span style={{color: 'var(--text-secondary)', fontSize: '0.9em', fontStyle: 'italic'}}>Auto-unlocks</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {activeTab === 'community' && (
                    <div>
                         <div className="search-container">
                            <i className="fas fa-search search-icon"></i>
                            <input 
                                type="text" 
                                className="search-input" 
                                placeholder="Search by username..." 
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && performSearch()}
                            />
                        </div>
                        
                        <div className="community-grid">
                            {searchResults.map(record => (
                                <div key={record.id} className="user-card" onClick={() => {
                                    // Normally navigate to user profile, here we could swap view to inspect them
                                    // For simplicity, just toast
                                    showToast(`Viewing ${record.username}'s stats is not fully implemented in this demo.`, 'info');
                                }}>
                                    <div 
                                        className="avatar" 
                                        style={{backgroundImage: `url(https://images.websim.com/avatar/${record.username})`}}
                                    ></div>
                                    <div className="user-card-info">
                                        <h4>{record.username}</h4>
                                        <p>{record.achievements ? record.achievements.length : 0} Badges Earned</p>
                                        <div style={{display:'flex', gap: '0.2rem', marginTop: '0.5rem'}}>
                                            {(record.achievements || []).slice(0, 3).map((b, i) => (
                                                 <img key={i} src={b.badge_url} style={{width: '20px', height: '20px', borderRadius: '50%'}} />
                                            ))}
                                            {(record.achievements || []).length > 3 && <span style={{fontSize: '0.7em', alignSelf: 'center'}}>+{(record.achievements.length - 3)}</span>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            </main>

            {/* Modal */}
            {selectedBadge && (
                <div className="modal-overlay" onClick={() => setSelectedBadge(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()}>
                        <button className="modal-close" onClick={() => setSelectedBadge(null)}>&times;</button>
                        <h2>{selectedBadge.title}</h2>
                        <img src={selectedBadge.badge_url} className="modal-badge-img" />
                        <p>{selectedBadge.description}</p>
                        <p style={{color: 'var(--text-secondary)', fontSize: '0.9em'}}>Earned on {new Date(selectedBadge.date_earned).toLocaleString()}</p>
                        <a 
                            href={selectedBadge.badge_url} 
                            download={`badge-${selectedBadge.id}.png`}
                            target="_blank"
                            className="action-btn"
                            style={{display: 'inline-block', marginTop: '1rem', textDecoration: 'none'}}
                        >
                            <i className="fas fa-download"></i> Download Badge
                        </a>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className="toast-container">
                    <div className="toast" style={{borderColor: toast.type === 'error' ? '#ff4444' : 'var(--success)'}}>
                        <i className={`fas ${toast.type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}`}></i>
                        {toast.msg}
                    </div>
                </div>
            )}
        </div>
    );
};

// Canvas Animation for Background
const initCanvas = () => {
    const canvas = document.getElementById('background-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let particles = [];
    
    class Particle {
        constructor() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2;
            this.speedX = Math.random() * 0.5 - 0.25;
            this.speedY = Math.random() * 0.5 - 0.25;
            this.opacity = Math.random() * 0.5 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x > canvas.width) this.x = 0;
            if (this.x < 0) this.x = canvas.width;
            if (this.y > canvas.height) this.y = 0;
            if (this.y < 0) this.y = canvas.height;
        }
        draw() {
            ctx.fillStyle = `rgba(100, 200, 255, ${this.opacity})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    for (let i = 0; i < 100; i++) particles.push(new Particle());

    const animate = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        requestAnimationFrame(animate);
    };
    animate();

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
};

initCanvas();

const root = ReactDOM.createRoot(document.getElementById('app-root'));
root.render(<App />);
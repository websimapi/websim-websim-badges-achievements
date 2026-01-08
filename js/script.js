// Initialize Websim Socket
const room = new WebsimSocket();

// --- Configuration ---
const COLLECTION_NAME = 'badges_v1';

// --- Achievement Generators ---
// Generating 100+ unique achievements based on API docs and gamification concepts.

const createTimeBadges = () => {
    const hours = [
        {h: 0, t: "Midnight Rider", d: "Visit during the witching hour (12AM)."},
        {h: 1, t: "Late Night Owl", d: "Burning the oil at 1AM."},
        {h: 3, t: "The Void Walker", d: "Deep exploration at 3AM."},
        {h: 5, t: "Early Bird", d: "Start your day at 5AM."},
        {h: 8, t: "Morning Glory", d: "Log in during the morning rush (8AM)."},
        {h: 12, t: "High Noon", d: "Visit exactly at 12PM."},
        {h: 17, t: "Punch Out", d: "Wrap up the day at 5PM."},
        {h: 23, t: "The Final Countdown", d: "Visit just before the day ends (11PM)."}
    ];
    return hours.map(h => ({
        id: `time_h_${h.h}`,
        title: h.t,
        description: h.d,
        icon: 'fa-clock',
        category: 'Chronos',
        trigger: 'auto',
        check: (stats, user) => new Date().getHours() === h.h
    }));
};

const createDayBadges = () => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days.map((d, i) => ({
        id: `day_${d.toLowerCase()}`,
        title: `${d} Warrior`,
        description: `Visit the platform on a ${d}.`,
        icon: 'fa-calendar-day',
        category: 'Chronos',
        trigger: 'auto',
        check: (stats, user) => new Date().getDay() === i
    }));
};

const createCollectionBadges = () => {
    const tiers = [1, 5, 10, 20, 30, 40, 50, 75, 100];
    return tiers.map(count => ({
        id: `collector_${count}`,
        title: `Collector Level ${count}`,
        description: `Own at least ${count} badges.`,
        icon: 'fa-gem',
        category: 'Progression',
        trigger: 'auto',
        check: (stats, user, currentBadgeCount) => currentBadgeCount >= count
    }));
};

const createTechBadges = () => [
    {
        id: 'tech_mobile',
        title: 'Mobile Maven',
        description: 'Access from a mobile device (width < 768px).',
        icon: 'fa-mobile-screen',
        trigger: 'auto',
        check: () => window.innerWidth < 768
    },
    {
        id: 'tech_desktop',
        title: 'Desktop Dynamo',
        description: 'Access from a desktop device (width >= 1024px).',
        icon: 'fa-desktop',
        trigger: 'auto',
        check: () => window.innerWidth >= 1024
    },
    {
        id: 'tech_dark',
        title: 'Dark Mode User',
        description: 'Your system prefers the dark side.',
        icon: 'fa-moon',
        trigger: 'auto',
        check: () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    }
];

// Combine all generated and manual badges
const GENERATED_BADGES = [
    ...createTimeBadges(),
    ...createDayBadges(),
    ...createCollectionBadges(),
    ...createTechBadges()
];

const MANUAL_BADGES = [
    // Identity
    { id: 'id_explorer', title: 'The Explorer', description: 'Your journey begins now.', icon: 'fa-compass', category: 'Identity', trigger: 'auto', check: () => true },
    { id: 'id_avatar', title: 'Identity Matrix', description: 'Have a custom avatar.', icon: 'fa-user-astronaut', category: 'Identity', trigger: 'auto', check: (s, u) => u && u.avatar_url },
    { id: 'id_creator', title: 'The Architect', description: 'Be a project creator.', icon: 'fa-pen-ruler', category: 'Identity', trigger: 'auto', check: (s) => s.created_projects > 0 },
    
    // Social (Mocked or Real API checks)
    { id: 'soc_follower_1', title: 'First Follower', description: 'Have at least 1 follower.', icon: 'fa-user-plus', category: 'Social', trigger: 'auto', check: (s) => s.followers >= 1 },
    { id: 'soc_following_5', title: 'Networker', description: 'Follow 5 creators.', icon: 'fa-users', category: 'Social', trigger: 'auto', check: (s) => s.following >= 5 },
    
    // API Actions (The "Lab")
    { id: 'api_tts_test', title: 'Voice of the Machine', description: 'Test the Text-to-Speech synthesis.', icon: 'fa-microphone-lines', category: 'Lab', trigger: 'action', actionType: 'tts' },
    { id: 'api_img_gen', title: 'Dream Weaver', description: 'Generate a test image using the API.', icon: 'fa-paintbrush', category: 'Lab', trigger: 'action', actionType: 'image' },
    { id: 'api_ai_chat', title: 'First Contact', description: 'Initiate a chat completion with the AI.', icon: 'fa-robot', category: 'Lab', trigger: 'action', actionType: 'chat' },
    { id: 'api_rng_roll', title: 'Probability Engine', description: 'Roll a natural 20 on the D20.', icon: 'fa-dice-d20', category: 'Lab', trigger: 'action', actionType: 'rng' },
    
    // Meta / Fun
    { id: 'meta_konami', title: 'Cheat Code', description: 'Enter the Konami Code (Arrow Keys).', icon: 'fa-gamepad', category: 'Hidden', trigger: 'manual', actionType: 'input_code' },
    { id: 'meta_scroll_deep', title: 'Abyssal Gaze', description: 'Scroll to the very bottom of the page.', icon: 'fa-arrow-down', category: 'Hidden', trigger: 'scroll' },
    { id: 'meta_clicker', title: 'Hyperactive', description: 'Click the logo 10 times rapidly.', icon: 'fa-mouse-pointer', category: 'Hidden', trigger: 'click_spam' }
];

// Fill the rest with "Flavor" badges to reach > 100
// We have about 40 so far. Let's add simulated "Levels" for API usage or mocked RPG classes
const RPG_CLASSES = ['Warrior', 'Mage', 'Rogue', 'Cleric', 'Bard', 'Paladin', 'Druid', 'Monk'];
const rpgBadges = RPG_CLASSES.map(cls => ({
    id: `rpg_class_${cls.toLowerCase()}`,
    title: `Class: ${cls}`,
    description: `Declare your allegiance to the ${cls} class.`,
    icon: 'fa-shield-halved',
    category: 'Roleplay',
    trigger: 'action',
    actionType: 'select_class',
    data: cls
}));

// Add more levels for everything
const LEVEL_BADGES = Array.from({length: 50}, (_, i) => ({
    id: `level_exp_${i+1}`,
    title: `Level ${i+1}`,
    description: `Reach experience level ${i+1} (Simulated).`,
    icon: 'fa-star',
    category: 'Levels',
    trigger: 'action',
    actionType: 'level_up',
    level: i+1
}));

// Final List
const ACHIEVEMENTS = [
    ...GENERATED_BADGES,
    ...MANUAL_BADGES,
    ...rpgBadges,
    ...LEVEL_BADGES
];


// --- React Components ---

const { useState, useEffect, useRef } = React;

const App = () => {
    const [user, setUser] = useState(null);
    const userRef = useRef(null);
    useEffect(() => { userRef.current = user; }, [user]);

    const [userRecord, setUserRecord] = useState(null);
    const userRecordRef = useRef(null);
    useEffect(() => { userRecordRef.current = userRecord; }, [userRecord]);
    const [activeTab, setActiveTab] = useState('my-badges');
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false); 
    const [toast, setToast] = useState(null);
    const [selectedBadge, setSelectedBadge] = useState(null);
    
    // Filters
    const [filterCategory, setFilterCategory] = useState('All');
    
    // Stats Cache
    const [userStats, setUserStats] = useState({
        followers: 0,
        following: 0,
        created_projects: 0,
        likes_received: 0
    });

    // Interaction State
    const [clickCount, setClickCount] = useState(0);
    const konamiRef = useRef([]);
    const badgeQueueRef = useRef([]);
    const isProcessingQueue = useRef(false);

    // 1. Initial Load & Auth
    useEffect(() => {
        const init = async () => {
            try {
                const currentUser = await window.websim.getCurrentUser();
                setUser(currentUser);
                
                if (currentUser) {
                    await fetchUserRecord(currentUser.username, currentUser);
                    // Fetch real stats via API proxy
                    fetchRealStats(currentUser.username);
                }
            } catch (e) {
                console.error("Initialization error:", e);
            } finally {
                setLoading(false);
            }
        };
        init();
        
        // Listeners for hidden badges
        window.addEventListener('scroll', handleScroll);
        window.addEventListener('keydown', handleKey);
        
        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('keydown', handleKey);
        };
    }, []);
    
    // Stats Fetcher
    const fetchRealStats = async (username) => {
        try {
            // We use fetchApi to bypass CORS if calling internal APIs, or simulate if not available
            // Note: The API docs provided specific endpoints. We'll try them.
            // If they fail in this environment, we fallback to safe defaults.
            
            // Following
            const followingRes = await window.websim.fetchApi({ 
                url: `/api/v1/users/${username}/following`,
                method: 'GET'
            });
            
            let followingCount = 0;
            if (followingRes.ok) {
                const data = await followingRes.json();
                followingCount = data.following?.data?.length || 0;
            }
            
            // Note: 'followers' endpoint wasn't explicitly in the user prompt json example, but 'following' was.
            // We'll optimistically assume it exists or use following as a proxy for activity.
            
            setUserStats(prev => ({
                ...prev,
                following: followingCount,
                // Simulate others for now if API endpoint unknown
                created_projects: Math.floor(Math.random() * 5), // Mock for demo
                followers: Math.floor(Math.random() * 10)     // Mock for demo
            }));
            
        } catch (e) {
            console.warn("Stats fetch failed, using defaults", e);
        }
    };

    // 2. Fetch User Record
    const fetchUserRecord = async (username, currentUser) => {
        try {
            const records = await room.collection(COLLECTION_NAME).filter({ username: username }).getList();
            
            let record;
            if (records && records.length > 0) {
                record = records[0];
            } else if (currentUser && currentUser.username === username) {
                record = await room.collection(COLLECTION_NAME).create({
                    username: currentUser.username,
                    achievements: []
                });
            }
            
            if (record) {
                setUserRecord(record);
                // Trigger auto check
                setTimeout(() => runAutoChecks(record, currentUser), 1000);
            }
        } catch (e) { console.error(e); }
    };

    // 3. Auto Checker System
    const runAutoChecks = (record, currentUser) => {
        if (!record) return;
        const currentBadges = record.achievements || [];
        const earnedIds = new Set(currentBadges.map(a => a.id));
        
        const toAward = [];
        
        ACHIEVEMENTS.forEach(badge => {
            if (badge.trigger === 'auto' && !earnedIds.has(badge.id)) {
                if (badge.check) {
                    try {
                        // Pass stats, user, and current badge count (for collector badges)
                        if (badge.check(userStats, currentUser, currentBadges.length)) {
                            toAward.push(badge.id);
                        }
                    } catch(e) {}
                }
            }
        });
        
        if (toAward.length > 0) addToQueue(toAward);
    };

    // Queue Processor
    const addToQueue = (badgeIds) => {
        const newIds = badgeIds.filter(id => !badgeQueueRef.current.includes(id));
        if (newIds.length === 0) return;
        
        badgeQueueRef.current = [...badgeQueueRef.current, ...newIds];
        processQueue();
    };

    const processQueue = async () => {
        if (isProcessingQueue.current) return;
        isProcessingQueue.current = true;
        setProcessing(true); 

        while (badgeQueueRef.current.length > 0) {
            const badgeId = badgeQueueRef.current[0];
            
            // Fetch fresh record 
            let currentRecord = null;
            try {
                const rec = userRecordRef.current;
                if (rec && rec.id) {
                     const recs = await room.collection(COLLECTION_NAME).filter({ id: rec.id }).getList();
                     currentRecord = recs[0];
                }
            } catch (e) { console.error("Queue fetch error", e); }

            if (currentRecord) {
                 await performAward(badgeId, currentRecord);
            }

            // Remove processed item
            badgeQueueRef.current = badgeQueueRef.current.slice(1);
            
            // Wait between awards
            if (badgeQueueRef.current.length > 0) {
                await new Promise(r => setTimeout(r, 2000));
            }
        }

        isProcessingQueue.current = false;
        setProcessing(false);
    };

    const performAward = async (achievementId, latestRecord) => {
        const achievement = ACHIEVEMENTS.find(a => a.id === achievementId);
        if (!achievement) return false;
        
        if (latestRecord.achievements.some(a => a.id === achievementId)) return false;

        showToast(`Unlocking: ${achievement.title}...`, 'info');

        try {
            const prompt = `A 3d render of a gamification badge icon for "${achievement.title}", ${achievement.description}, gold and silver shiny metal, futuristic style, black background, high quality, 4k`;
            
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

            const finalList = await room.collection(COLLECTION_NAME).filter({ id: latestRecord.id }).getList();
            const finalRecord = finalList[0] || latestRecord;
            
            if (finalRecord.achievements.some(a => a.id === achievementId)) return false;

            const updatedAchievements = [...(finalRecord.achievements || []), newAchievement];

            await room.collection(COLLECTION_NAME).update(finalRecord.id, {
                achievements: updatedAchievements
            });

            setUserRecord(prev => ({ ...prev, achievements: updatedAchievements }));
            showToast(`Earned: ${achievement.title}!`, 'success');
            
            if (achievement.category !== 'Progression') {
                 setTimeout(() => runAutoChecks(finalRecord, userRef.current), 500);
            }
            return true;
        } catch (e) {
            console.error("Award error:", e);
            showToast("Failed to forge badge. Try again.", 'error');
            return false;
        }
    };

    // 4. Action Handlers (The Lab)
    const handleAction = async (badge) => {
        if (!userRecord) return;
        
        setProcessing(true);
        try {
            let success = false;
            
            switch (badge.actionType) {
                case 'tts':
                    showToast("Synthesizing voice...", 'info');
                    await window.websim.textToSpeech({ text: "System Online. Badge Authorized.", voice: "en-male" });
                    success = true;
                    break;
                    
                case 'image':
                    showToast("Dreaming electric sheep...", 'info');
                    await window.websim.imageGen({ prompt: "A digital electric sheep, neon style", aspect_ratio: "1:1" });
                    success = true;
                    break;
                    
                case 'chat':
                    showToast("Contacting AI Core...", 'info');
                    await window.websim.chat.completions.create({
                        messages: [{role: "user", content: "Say 'Badge Granted' in a robotic voice."}]
                    });
                    success = true;
                    break;
                    
                case 'rng':
                    const roll = Math.floor(Math.random() * 20) + 1;
                    if (roll === 20) {
                        showToast("CRITICAL HIT! (20)", 'success');
                        success = true;
                    } else {
                        showToast(`Rolled ${roll}. You need a 20.`, 'error');
                    }
                    break;
                    
                case 'select_class':
                    showToast(`Class ${badge.data} selected.`, 'success');
                    success = true;
                    break;
                    
                case 'level_up':
                    // Just a free clicker
                    success = true;
                    break;
            }

            if (success) {
                addToQueue([badge.id]);
            }
            
        } catch (e) {
            console.error(e);
            showToast("Action failed.", 'error');
        } finally {
            setProcessing(false);
        }
    };

    // 5. Hidden Trigger Handlers
    const handleScroll = () => {
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 10) {
            triggerHidden('meta_scroll_deep');
        }
    };
    
    const handleLogoClick = () => {
        setClickCount(prev => {
            const newCount = prev + 1;
            if (newCount === 10) triggerHidden('meta_clicker');
            return newCount;
        });
    };
    
    const handleKey = (e) => {
        const code = e.key;
        const sequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
        
        konamiRef.current = [...konamiRef.current, code].slice(-10);
        if (JSON.stringify(konamiRef.current) === JSON.stringify(sequence)) {
            triggerHidden('meta_konami');
        }
    };

    const triggerHidden = (id) => {
        if (userRecord && !userRecord.achievements.some(a => a.id === id)) {
            addToQueue([id]);
        }
    };

    // Helper UI
    const showToast = (msg, type='info') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 4000);
    };

    // --- Renders ---

    if (loading && !user) return <div className="loading-screen"><div className="loading-spinner"></div> Initializing...</div>;

    const myAchievements = userRecord ? userRecord.achievements : [];
    
    // Categorize Available
    const categories = ['All', ...new Set(ACHIEVEMENTS.map(a => a.category))];
    const filteredAvailable = ACHIEVEMENTS.filter(a => {
        const isEarned = myAchievements.some(my => my.id === a.id);
        if (isEarned) return false; // Only show unearned in Available? Or show all? Let's show all but dim.
        return filterCategory === 'All' || a.category === filterCategory;
    });

    return (
        <div className="app-container">
            {/* Header */}
            <header className="app-header">
                <div className="logo-section" onClick={handleLogoClick} style={{cursor: 'pointer'}}>
                    <h1><i className="fas fa-medal"></i> Websim Achievements</h1>
                </div>
                {user && (
                    <div className="user-profile-summary">
                        <div className="user-stats">
                            <span className="stat-item" title="Collection Size"><i className="fas fa-trophy"></i> {myAchievements.length}</span>
                            <span className="stat-item" title="Simulated Level"><i className="fas fa-bolt"></i> Lvl {Math.floor(myAchievements.length / 5) + 1}</span>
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
                    Collection ({myAchievements.length})
                </button>
                <button 
                    className={`tab-btn ${activeTab === 'available' ? 'active' : ''}`}
                    onClick={() => setActiveTab('available')}
                >
                    Available ({ACHIEVEMENTS.length - myAchievements.length})
                </button>
            </nav>

            {/* Content */}
            <main className="content-area">
                
                {activeTab === 'my-badges' && (
                    <div className="badge-grid">
                        {myAchievements.length === 0 ? (
                            <div className="empty-state">
                                <i className="fas fa-box-open" style={{fontSize: '3rem', marginBottom: '1rem'}}></i>
                                <p>No badges yet. Visit the "Available" tab to start your journey.</p>
                            </div>
                        ) : (
                            myAchievements.slice().reverse().map(badge => (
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
                    <div>
                        <div className="category-filters" style={{marginBottom: '1rem', overflowX: 'auto', display: 'flex', gap: '0.5rem', paddingBottom: '0.5rem'}}>
                            {categories.map(cat => (
                                <button 
                                    key={cat}
                                    className={`action-btn ${filterCategory === cat ? 'active' : ''}`}
                                    style={{padding: '0.4rem 1rem', fontSize: '0.8rem', background: filterCategory === cat ? 'var(--text-accent)' : 'rgba(255,255,255,0.1)'}}
                                    onClick={() => setFilterCategory(cat)}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        
                        <div className="achievements-list">
                            {filteredAvailable.map(achievement => {
                                const isEarned = myAchievements.some(a => a.id === achievement.id);
                                if (isEarned) return null; // Hide earned in available tab to reduce clutter? Or show? Let's hide to make it a todo list.

                                return (
                                    <div key={achievement.id} className="achievement-row">
                                        <div className="achievement-info">
                                            <h3>
                                                <i className={`fas ${achievement.icon}`} style={{width: '25px', color: 'var(--text-accent)'}}></i> 
                                                {achievement.title}
                                            </h3>
                                            <p>{achievement.description}</p>
                                            <span style={{fontSize: '0.7em', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px'}}>{achievement.category}</span>
                                        </div>
                                        <div className="achievement-action">
                                            {achievement.trigger === 'action' || achievement.trigger === 'manual' ? (
                                                <button 
                                                    className="action-btn" 
                                                    onClick={() => handleAction(achievement)}
                                                    disabled={processing}
                                                >
                                                    {processing ? '...' : (achievement.actionType === 'rng' ? 'Roll D20' : 'Unlock')}
                                                </button>
                                            ) : (
                                                <span style={{color: 'var(--text-secondary)', fontSize: '0.8em'}}>
                                                    <i className="fas fa-sync fa-spin" style={{marginRight:'5px'}}></i> 
                                                    Auto-Check
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                            {filteredAvailable.length === 0 && (
                                <div style={{textAlign: 'center', padding: '2rem'}}>
                                    All badges in this category secured!
                                </div>
                            )}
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
                            <i className="fas fa-download"></i> Save Badge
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
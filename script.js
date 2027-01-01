/* =========================================
   ASANÉLIA — MAIN WEBSITE SCRIPT
   Celestial Dragon Astrolabe Edition
   Connected Cinematic Birthday Journey
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const STORAGE_KEY = "asanelia-universe-config-v1";
    const originalConfig = window.ASAN_CONFIG || {};

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function mergeConfig(base, saved) {
        if (!saved || typeof saved !== "object") return clone(base);

        const result = clone(base);
        Object.keys(saved).forEach((key) => {
            const savedVal = saved[key];
            const baseVal = result[key];

            if (
                savedVal &&
                typeof savedVal === "object" &&
                !Array.isArray(savedVal) &&
                baseVal &&
                typeof baseVal === "object" &&
                !Array.isArray(baseVal)
            ) {
                result[key] = { ...baseVal, ...savedVal };
            } else {
                result[key] = savedVal;
            }
        });
        return result;
    }

    let config = clone(originalConfig);

    // =========================================
    // RESTORE SAVED CONFIGURATION
    // =========================================

    try {
        const savedConfig = localStorage.getItem(STORAGE_KEY);
        if (savedConfig) {
            config = mergeConfig(originalConfig, JSON.parse(savedConfig));
        }
    } catch (error) {
        console.warn("ASANÉLIA: Could not restore configuration.", error);
    }

    const byId = (id) => document.getElementById(id);
    const screens = document.querySelectorAll(".screen");

    // =========================================
    // ASANELIA MUSIC SYSTEM
    // =========================================

    const mainTheme = new Audio("./assets/audio/main-theme.mp3");
    const birthdayTheme = new Audio("./assets/audio/birthday-theme.mp3");
    const musicToggle = byId("music-toggle");
    const musicVolume = byId("music-volume");

    mainTheme.loop = true;
    mainTheme.preload = "auto";
    birthdayTheme.loop = true;
    birthdayTheme.preload = "auto";

    let musicEnabled = true;
    let activeTheme = mainTheme;
    let masterVolume = 0.50;

    function applyMusicVolume() {
        mainTheme.volume = masterVolume * 0.90;
        birthdayTheme.volume = masterVolume;
        if (musicVolume) musicVolume.value = String(Math.round(masterVolume * 100));
    }

    function updateMusicControl() {
        if (!musicToggle) return;
        musicToggle.textContent = musicEnabled ? "♫" : "♪";
        musicToggle.setAttribute("aria-pressed", String(musicEnabled));
        musicToggle.setAttribute("aria-label", musicEnabled ? "Mute music" : "Turn music on");
        musicToggle.title = musicEnabled ? "Mute music" : "Turn music on";
        musicToggle.classList.toggle("is-muted", !musicEnabled);
    }

    function playAudio(audio, label) {
        if (!musicEnabled) return;
        const result = audio.play();
        if (result && typeof result.catch === "function") {
            result.catch((error) => {
                // Browsers block autoplay until the visitor interacts.
                if (error.name !== "NotAllowedError") {
                    console.warn(`ASANELIA: Could not play ${label}.`, error);
                }
            });
        }
    }

    function playMainTheme() {
        activeTheme = mainTheme;
        if (!musicEnabled || !mainTheme.paused) return;
        birthdayTheme.pause();
        playAudio(mainTheme, "main theme");
    }

    function stopMainTheme() {
        mainTheme.pause();
    }

    function playBirthdayTheme() {
        activeTheme = birthdayTheme;
        if (!musicEnabled) return;
        stopMainTheme();
        if (!birthdayTheme.paused) return;
        birthdayTheme.currentTime = 0;
        playAudio(birthdayTheme, "birthday theme");
    }

    function stopBirthdayTheme() {
        birthdayTheme.pause();
        birthdayTheme.currentTime = 0;
    }

    function updateMusicForScreen(screenName) {
        if (screenName === "home" || screenName === "explore") {
            stopBirthdayTheme();
            playMainTheme();
        } else if (screenName === "special-day") {
            // Keep the first music playing throughout the Special Day opening.
            // This screen change is triggered by a visitor click, so request playback
            // directly here as well as from the general main-theme helper.
            activeTheme = mainTheme;
            if (musicEnabled) {
                birthdayTheme.pause();
                playAudio(mainTheme, "main theme");
            }
        } else {
            stopMainTheme();
            stopBirthdayTheme();
            activeTheme = null;
        }
    }

    function setMusicEnabled(enabled) {
        musicEnabled = enabled;
        if (!musicEnabled) {
            mainTheme.pause();
            birthdayTheme.pause();
        } else if (activeTheme) {
            playAudio(activeTheme, activeTheme === birthdayTheme ? "birthday theme" : "main theme");
        }
        updateMusicControl();
    }

    musicToggle?.addEventListener("click", () => {
        setMusicEnabled(!musicEnabled);
    });

    musicVolume?.addEventListener("input", () => {
        masterVolume = Number(musicVolume.value) / 100;
        applyMusicVolume();
    });

    applyMusicVolume();
    updateMusicControl();

    // Try the universe theme on load. If autoplay is blocked, the first
    // visitor interaction starts it. The visible control can mute or unmute.
    playMainTheme();

    const resumeMainTheme = () => {
        if (musicEnabled && activeTheme === mainTheme && mainTheme.paused) {
            playMainTheme();
        }
    };

    document.addEventListener("pointerdown", resumeMainTheme, { once: true });
    document.addEventListener("keydown", resumeMainTheme, { once: true });

    function makeElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    // =========================================
    // SIMPLE BIRTHDAY PHOTO JOURNEY
    // =========================================

    let birthdayTimers = [];
    let birthdayJourneyStarted = false;
    let birthdaySequenceStarted = false;
    let birthdayJourneyVersion = 0;

    const BIRTHDAY_OPENING_DURATION = 10000;
    const BIRTHDAY_PHOTO_DURATION = 20000;
    const BIRTHDAY_FINAL_WORLD_DURATION = 10000;

    const birthdayExperience = byId("birthday-experience");
    const birthdayScene = byId("birthday-scene");
    const secretPassage = byId("secret-passage");
    const birthdayStageContainer = byId("birthday-stage-container");
    const birthdayBlackout = byId("birthday-blackout");
    const birthdayWorld = byId("birthday-world");
    const asuraEnvelope = byId("asura-envelope");
    const asuraLetterModal = byId("asura-letter-modal");
    const asuraLetterClose = byId("asura-letter-close");

    function clearBirthdayTimers() {
        birthdayTimers.forEach((timer) => window.clearTimeout(timer));
        birthdayTimers = [];
    }

    function birthdayDelay(callback, delay, version) {
        const timer = window.setTimeout(() => {
            if (version !== birthdayJourneyVersion) return;
            callback();
        }, delay);
        birthdayTimers.push(timer);
        return timer;
    }

    function resetBirthdayJourney() {
        if (!birthdayExperience) return;

        birthdaySequenceStarted = false;
        document.body.classList.remove("birthday-fullscreen");
        birthdayExperience.classList.remove("journey-running", "journey-complete", "portal-revealed", "letter-read");

        birthdayScene?.classList.remove("portal-entered", "scene-transitioning");
        birthdayScene?.classList.add("scene-opening");

        if (secretPassage) secretPassage.classList.remove("active", "awakened");

        if (birthdayStageContainer) {
            birthdayStageContainer.classList.remove("active");
            birthdayStageContainer.querySelectorAll(".birthday-stage").forEach((stage) => {
                stage.classList.remove("active");
                stage.setAttribute("aria-hidden", "true");
            });
        }

        birthdayBlackout?.classList.remove("active");
        birthdayWorld?.classList.remove("visible", "welcome-started", "world-exploring", "journey-complete");
        asuraEnvelope?.classList.remove("visible");
        asuraLetterModal?.classList.remove("open");
        asuraLetterModal?.setAttribute("aria-hidden", "true");

        ["welcome-line-one", "welcome-line-two", "welcome-title", "welcome-subtitle", "birthday-world-label"]
            .forEach((id) => byId(id)?.classList.remove("visible"));

        const openingContent = birthdayScene?.querySelector(".scene-opening-content");
        if (openingContent) {
            openingContent.style.opacity = "";
            openingContent.style.visibility = "";
        }
    }

    function stopBirthdayJourney() {
        birthdayJourneyVersion++;
        clearBirthdayTimers();
        birthdayJourneyStarted = false;
        resetBirthdayJourney();
    }

    function awakenSecretPassage(version) {
        if (version !== birthdayJourneyVersion || !secretPassage) return;

        // Remove all opening writing when the portal appears.
        birthdayExperience?.classList.add("portal-revealed");
        secretPassage.classList.add("active", "awakened");
    }

    function startBirthdayPhotoSequence(version) {
        if (
            version !== birthdayJourneyVersion ||
            !birthdayJourneyStarted ||
            birthdaySequenceStarted ||
            !secretPassage?.classList.contains("active")
        ) return;

        birthdaySequenceStarted = true;
        document.body.classList.add("birthday-fullscreen");
        playBirthdayTheme();

        // The portal disappears. The five pictures then change automatically,
        // with no camera movement, particles, or cinematic stage animation.
        birthdayScene?.classList.add("portal-entered");
        birthdayStageContainer?.classList.add("active");

        const stages = Array.from(birthdayStageContainer?.querySelectorAll(".birthday-stage") || []);
        if (stages.length !== 5) {
            console.error("ASANELIA: The birthday slideshow needs exactly five stage images.");
            return;
        }

        // Use a softened, blurred copy of each photograph as the backdrop.
        // The foreground image stays fully visible, including on narrow phones.
        stages.forEach((stage) => {
            const image = stage.querySelector("img");
            if (image) {
                const imageSource = image.currentSrc || image.src;
                stage.style.setProperty("--stage-image", `url("${imageSource}")`);
            }
        });

        function showPhoto(index) {
            if (version !== birthdayJourneyVersion) return;
            stages.forEach((stage, stageIndex) => {
                const isActive = stageIndex === index;
                stage.classList.toggle("active", isActive);
                stage.setAttribute("aria-hidden", String(!isActive));
            });
        }

        showPhoto(0);
        for (let index = 1; index < stages.length; index++) {
            birthdayDelay(() => showPhoto(index), index * BIRTHDAY_PHOTO_DURATION, version);
        }

        // Five photos × 20 seconds = 100 seconds. Then show the final world.
        birthdayDelay(() => {
            birthdayStageContainer?.classList.remove("active");
            revealBirthdayWorld(version);
        }, stages.length * BIRTHDAY_PHOTO_DURATION, version);
    }

    secretPassage?.addEventListener("click", () => {
        startBirthdayPhotoSequence(birthdayJourneyVersion);
    });

    secretPassage?.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            startBirthdayPhotoSequence(birthdayJourneyVersion);
        }
    });

    function revealBirthdayWorld(version) {
        if (version !== birthdayJourneyVersion || !birthdayWorld) return;

        birthdayWorld.classList.add("visible", "welcome-started");
        ["welcome-line-one", "welcome-line-two", "welcome-title", "welcome-subtitle", "birthday-world-label"]
            .forEach((id) => byId(id)?.classList.add("visible"));

        // Show the final scene writing for 10 seconds, then clear it
        // and reveal Asura's large centred envelope.
        birthdayDelay(() => {
            ["welcome-line-one", "welcome-line-two", "welcome-title", "welcome-subtitle", "birthday-world-label"]
                .forEach((id) => byId(id)?.classList.remove("visible"));
            birthdayWorld.classList.add("journey-complete");
            birthdayExperience?.classList.add("journey-complete");
            asuraEnvelope?.classList.add("visible");
        }, BIRTHDAY_FINAL_WORLD_DURATION, version);
    }

    asuraEnvelope?.addEventListener("click", () => {
        asuraLetterModal?.classList.add("open");
        asuraLetterModal?.setAttribute("aria-hidden", "false");
        asuraLetterClose?.focus();
    });

    function closeAsuraLetter() {
        asuraLetterModal?.classList.remove("open");
        asuraLetterModal?.setAttribute("aria-hidden", "true");
        birthdayExperience?.classList.add("letter-read");
        asuraEnvelope?.focus();
    }

    asuraLetterClose?.addEventListener("click", closeAsuraLetter);

    asuraLetterModal?.addEventListener("click", (event) => {
        if (event.target === asuraLetterModal) {
            closeAsuraLetter();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && asuraLetterModal?.classList.contains("open")) {
            closeAsuraLetter();
        }
    });

    function startBirthdayJourney() {
        if (!birthdayExperience || !birthdayScene) return;

        birthdayJourneyVersion++;
        const version = birthdayJourneyVersion;
        clearBirthdayTimers();
        resetBirthdayJourney();

        birthdayJourneyStarted = true;
        birthdayExperience.classList.add("journey-running");

        // The opening scene remains for 10 seconds, then only the portal remains.
        birthdayDelay(() => awakenSecretPassage(version), BIRTHDAY_OPENING_DURATION, version);
    }

    // =========================================
    // SCREEN NAVIGATION
    // =========================================

    function showScreen(screenName) {
        const targetScreen = byId(screenName);
        if (!targetScreen) return;

        if (screenName !== "special-day") {
            stopBirthdayJourney();
        }

        screens.forEach((screen) => {
            screen.classList.remove("active");
            screen.hidden = true;
        });

        targetScreen.hidden = false;
        targetScreen.classList.add("active");

        if (screenName === "special-day") {
            startBirthdayJourney();
        }

        updateMusicForScreen(screenName);

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    document.addEventListener("click", (event) => {
        const navigationButton = event.target.closest("[data-screen]");
        if (!navigationButton) return;

        event.preventDefault();
        showScreen(navigationButton.dataset.screen);
    });

    // =========================================
    // BACKGROUND STARS
    // =========================================

    const starsContainer = byId("stars");
    if (starsContainer && starsContainer.children.length === 0) {
        for (let i = 0; i < 100; i++) {
            const star = makeElement("span", "star");
            star.style.left = `${Math.random() * 100}%`;
            star.style.top = `${Math.random() * 100}%`;
            star.style.animationDelay = `${Math.random() * 5}s`;
            starsContainer.appendChild(star);
        }
    }

    // =========================================
    // CELESTIAL DRAGON ASTROLABE
    // =========================================

    const astrolabe = byId("astrolabe-rotor");
    const astrolabeEnter = byId("astrolabe-enter");
    const selectedTitle = byId("selected-gate-title");
    const selectedDescription = byId("selected-gate-description");
    const selectionLabel = byId("astrolabe-selection");
    const gateButtons = Array.from(document.querySelectorAll(".astrolabe-gate"));
    const dragonArtwork = byId("astrolabe-dragon");
    const selectedGatePortal = byId("selected-gate-portal");
    const selectedGateArt = byId("selected-gate-art");

    const gates = [
        {
            id: "special-day",
            title: "A Special Day",
            description: "A celebration written among the stars.",
            message: "THE GOLDEN GATE IS AWAKE",
            image: "assets/images/portals/special-day-portal.png",
            sealed: false
        },
        {
            id: "world",
            title: "Lands of Mysteries",
            description: "Discover forgotten lands and ancient wonders.",
            message: "THE EMERALD PATH IS OPEN",
            image: "assets/images/portals/lands-portal.png",
            sealed: false
        },
        {
            id: "memories",
            title: "Dreams",
            description: "A sanctuary for stories and treasured memories.",
            message: "THE DREAMING GATE IS OPEN",
            image: "assets/images/portals/dreams-portal.png",
            sealed: false
        },
        {
            id: "whispers",
            title: "Whispers",
            description: "A quiet path, waiting for its awakening.",
            message: "THIS GATE REMAINS SEALED",
            image: "assets/images/portals/whispers-portal.png",
            sealed: true
        }
    ];

    let currentRotation = 0;
    let selectedGateIndex = 0;

    let pointerIsDown = false;
    let pointerHasMoved = false;
    let pointerStartAngle = 0;
    let rotationAtPointerStart = 0;
    let lastPointerAngle = 0;
    let lastPointerTime = 0;
    let pointerVelocity = 0;
    let snapTimeoutId = 0;

    if (dragonArtwork) {
        dragonArtwork.addEventListener("error", () => {
            dragonArtwork.style.display = "none";
        });
    }

    if (selectedGateArt) {
        selectedGateArt.addEventListener("error", () => {
            selectedGateArt.style.opacity = "0";
            selectedGateArt.closest(".selected-gate-portal")?.classList.add("art-unavailable");
        });
        selectedGateArt.addEventListener("load", () => {
            selectedGateArt.style.opacity = "1";
            selectedGateArt.closest(".selected-gate-portal")?.classList.remove("art-unavailable");
        });
    }

    function normalizeAngle(angle) {
        return ((angle % 360) + 360) % 360;
    }

    function getPointerAngle(event) {
        if (!astrolabe) return 0;
        const rect = astrolabe.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        return Math.atan2(event.clientY - centerY, event.clientX - centerX) * (180 / Math.PI);
    }

    function getClosestGate(angle) {
        const normalized = normalizeAngle(angle);
        return Math.round(normalizeAngle(360 - normalized) / 90) % gates.length;
    }

    function updateSelectedGate(index) {
        const gate = gates[index];
        if (!gate) return;

        selectedGateIndex = index;

        gateButtons.forEach((button, buttonIndex) => {
            const selected = buttonIndex === index;
            button.classList.toggle("selected", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        if (selectedTitle) selectedTitle.textContent = gate.title;
        if (selectedDescription) selectedDescription.textContent = gate.description;

        if (selectedGateArt) {
            selectedGateArt.src = gate.image;
            selectedGateArt.alt = `${gate.title} celestial moon portal`;
        }
        if (selectedGatePortal) {
            selectedGatePortal.setAttribute("aria-label", `Enter ${gate.title}`);
            selectedGatePortal.disabled = gate.sealed;
            selectedGatePortal.classList.toggle("is-sealed", gate.sealed);
        }
        if (selectionLabel) selectionLabel.textContent = gate.message;

        if (astrolabeEnter) {
            astrolabeEnter.disabled = gate.sealed;
            astrolabeEnter.innerHTML = gate.sealed
                ? "GATE SEALED"
                : 'ENTER GATE <span aria-hidden="true">→</span>';
        }
    }

    function applyWheelTransform(angle) {
        currentRotation = angle;
        if (!astrolabe) return;

        astrolabe.style.transform = `rotate(${angle}deg)`;
        astrolabe.querySelectorAll(".astrolabe-gate-content").forEach((content) => {
            content.style.transform = `rotate(${-angle}deg)`;
        });
    }

    function updateRotation(angle) {
        applyWheelTransform(angle);
        updateSelectedGate(getClosestGate(angle));
    }

    function getSnappedRotation(index, startingAngle = currentRotation) {
        const targetAngle = -index * 90;
        return targetAngle + 360 * Math.round((startingAngle - targetAngle) / 360);
    }

    function rotateToGate(index) {
        if (index < 0 || index >= gates.length) return;
        window.clearTimeout(snapTimeoutId);
        astrolabe?.classList.remove("dragging");
        updateRotation(getSnappedRotation(index));
    }

    function rotateBy(direction) {
        const targetIndex = (selectedGateIndex + direction + gates.length) % gates.length;
        rotateToGate(targetIndex);
    }

    function enterSelectedGate() {
        const gate = gates[selectedGateIndex];
        if (!gate || gate.sealed) return;
        showScreen(gate.id);
    }

    gateButtons.forEach((button, index) => {
        button.addEventListener("click", (event) => {
            event.stopPropagation();

            if (pointerHasMoved) {
                pointerHasMoved = false;
                return;
            }

            if (index === selectedGateIndex) {
                enterSelectedGate();
            } else {
                rotateToGate(index);
            }
        });
    });

    astrolabeEnter?.addEventListener("click", (event) => {
        event.stopPropagation();
        enterSelectedGate();
    });

    selectedGatePortal?.addEventListener("click", (event) => {
        event.stopPropagation();
        enterSelectedGate();
    });

    astrolabe?.addEventListener("pointerdown", (event) => {
        if (event.button !== undefined && event.button !== 0) return;
        if (event.target.closest(".astrolabe-gate")) return;

        window.clearTimeout(snapTimeoutId);
        pointerIsDown = true;
        pointerHasMoved = false;

        pointerStartAngle = getPointerAngle(event);
        rotationAtPointerStart = currentRotation;
        lastPointerAngle = pointerStartAngle;
        lastPointerTime = performance.now();
        pointerVelocity = 0;

        astrolabe.classList.add("dragging");

        try {
            astrolabe.setPointerCapture(event.pointerId);
        } catch (_error) {
            // Optional
        }
    });

    astrolabe?.addEventListener("pointermove", (event) => {
        if (!pointerIsDown) return;

        const pointerAngle = getPointerAngle(event);
        let difference = pointerAngle - pointerStartAngle;
        if (difference > 180) difference -= 360;
        if (difference < -180) difference += 360;

        if (Math.abs(difference) > 4) {
            pointerHasMoved = true;
        }

        const now = performance.now();
        const dt = Math.max(1, now - lastPointerTime);
        let angleDelta = pointerAngle - lastPointerAngle;
        if (angleDelta > 180) angleDelta -= 360;
        if (angleDelta < -180) angleDelta += 360;

        pointerVelocity = angleDelta / dt;
        lastPointerAngle = pointerAngle;
        lastPointerTime = now;

        updateRotation(rotationAtPointerStart + difference);
    });

    function finishPointerInteraction(event) {
        if (!pointerIsDown) return;
        pointerIsDown = false;

        try {
            if (event && astrolabe?.hasPointerCapture(event.pointerId)) {
                astrolabe.releasePointerCapture(event.pointerId);
            }
        } catch (_error) {
            // Optional
        }

        astrolabe?.classList.remove("dragging");

        if (!pointerHasMoved) return;

        const momentum = Math.max(-55, Math.min(55, pointerVelocity * 550));
        const projected = currentRotation + momentum;
        const nearestGate = getClosestGate(projected);

        updateRotation(getSnappedRotation(nearestGate, projected));

        snapTimeoutId = window.setTimeout(() => {
            pointerHasMoved = false;
        }, 120);
    }

    astrolabe?.addEventListener("pointerup", finishPointerInteraction);
    astrolabe?.addEventListener("pointercancel", finishPointerInteraction);

    byId("astrolabe-left")?.addEventListener("click", () => rotateBy(-1));
    byId("astrolabe-right")?.addEventListener("click", () => rotateBy(1));

    document.addEventListener("keydown", (event) => {
        const exploreScreen = byId("explore");
        if (!exploreScreen?.classList.contains("active")) return;

        const target = event.target;
        if (
            target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement ||
            target instanceof HTMLSelectElement
        ) {
            return;
        }

        if (event.key === "ArrowLeft") {
            event.preventDefault();
            rotateBy(-1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            rotateBy(1);
        } else if (event.key === "Enter" && (target === astrolabe || target === document.body)) {
            event.preventDefault();
            enterSelectedGate();
        }
    });

    if (astrolabe) {
        updateRotation(0);
    }

    // =========================================
    // LANDS OF MYSTERIES & DREAMS
    // =========================================

    function renderLocations() {
        const grid = byId("location-grid");
        if (!grid) return;
        grid.replaceChildren();

        (config.regions || []).forEach((region) => {
            const card = makeElement("article", "location-card");
            card.appendChild(makeElement("p", "card-category", region.category || "A LAND OF ASANÉLIA"));
            card.appendChild(makeElement("h3", "", region.name || "Unnamed Land"));
            card.appendChild(makeElement("p", "", region.description || "A mystery awaits discovery."));

            const button = makeElement("button", "secondary-button", "Discover this land");
            button.type = "button";
            button.addEventListener("click", () => showRegion(region.id));

            card.appendChild(button);
            grid.appendChild(card);
        });
    }

    function showRegion(regionId) {
        const region = (config.regions || []).find((item) => item.id === regionId);
        if (!region) return;

        const title = byId("region-title");
        const description = byId("region-description");
        const content = byId("region-content");
        if (!title || !description || !content) return;

        title.textContent = region.name || "Unknown Place";
        description.textContent = region.description || "A new discovery awaits.";
        content.replaceChildren();

        const list = makeElement("div", "discovery-list");
        (region.discoveries || []).forEach((discovery) => {
            list.appendChild(makeElement("div", "discovery-item", discovery));
        });

        content.appendChild(list);
        showScreen("region-detail");
    }

    function renderMemories() {
        const grid = byId("memory-grid");
        if (!grid) return;
        grid.replaceChildren();

        (config.memories || []).forEach((memory) => {
            const card = makeElement("article", "memory-card");
            card.appendChild(makeElement("div", "memory-symbol", memory.symbol || "✧"));
            card.appendChild(makeElement("h3", "", memory.title || "Untitled Memory"));
            card.appendChild(makeElement("p", "", memory.description || "A moment to keep."));
            if (memory.date) {
                card.appendChild(makeElement("p", "card-category", memory.date));
            }
            grid.appendChild(card);
        });
    }

    // =========================================
    // ARCHITECT'S CHAMBER
    // =========================================

    function setStatus(message) {
        const status = byId("editor-status");
        if (status) status.textContent = message;
    }

    function renderEditorLists() {
        const locationsContainer = byId("editor-locations");
        const memoriesContainer = byId("editor-memories");

        if (locationsContainer) {
            locationsContainer.replaceChildren();
            (config.regions || []).forEach((region) => {
                const item = makeElement("div", "editor-item");
                const details = makeElement("div");
                details.appendChild(makeElement("strong", "", region.name || "Unnamed Land"));
                details.appendChild(makeElement("p", "", region.description || ""));

                const remove = makeElement("button", "", "Remove");
                remove.type = "button";
                remove.addEventListener("click", () => {
                    config.regions = config.regions.filter((entry) => entry.id !== region.id);
                    renderAll();
                    setStatus("Location removed. Save Changes to keep it.");
                });

                item.append(details, remove);
                locationsContainer.appendChild(item);
            });
        }

        if (memoriesContainer) {
            memoriesContainer.replaceChildren();
            (config.memories || []).forEach((memory) => {
                const item = makeElement("div", "editor-item");
                const details = makeElement("div");
                details.appendChild(makeElement("strong", "", memory.title || "Untitled Memory"));
                details.appendChild(makeElement("p", "", memory.description || ""));

                const remove = makeElement("button", "", "Remove");
                remove.type = "button";
                remove.addEventListener("click", () => {
                    config.memories = config.memories.filter((entry) => entry.id !== memory.id);
                    renderAll();
                    setStatus("Memory removed. Save Changes to keep it.");
                });

                item.append(details, remove);
                memoriesContainer.appendChild(item);
            });
        }
    }

    function applyConfig() {
        const identity = config.identity || {};
        const theme = config.theme || {};
        const settings = config.settings || {};

        const title = document.querySelector(".main-title");
        const subtitle = document.querySelector(".subtitle");
        const motto = document.querySelector(".welcome-description");
        const footer = document.querySelector(".home-footer");

        if (title) title.textContent = identity.name || "ASANÉLIA";
        if (subtitle) subtitle.textContent = identity.subtitle || "THE UNIVERSE BEYOND THE MOON";
        if (motto) motto.textContent = identity.motto || "Where Dreams Begin, Myths Rise, and Memories Become Stars.";
        if (footer) footer.textContent = identity.description || "A universe where every life has a place.";

        if (theme.background) {
            document.documentElement.style.setProperty("--midnight", theme.background);
        }

        if (starsContainer) {
            starsContainer.style.display = settings.showStars === false ? "none" : "block";
        }

        const moonGlow = document.querySelector(".moon-glow");
        if (moonGlow) {
            moonGlow.style.display = settings.showMoon === false ? "none" : "block";
        }

        const nameInput = byId("edit-name");
        const subtitleInput = byId("edit-subtitle");
        const mottoInput = byId("edit-motto");
        const themeInput = byId("edit-theme");
        const moonInput = byId("setting-show-moon");
        const starsInput = byId("setting-show-stars");

        if (nameInput) nameInput.value = identity.name || "";
        if (subtitleInput) subtitleInput.value = identity.subtitle || "";
        if (mottoInput) mottoInput.value = identity.motto || "";
        if (themeInput) themeInput.value = theme.background || "#050912";
        if (moonInput) moonInput.checked = settings.showMoon !== false;
        if (starsInput) starsInput.checked = settings.showStars !== false;
    }

    function renderAll() {
        applyConfig();
        renderLocations();
        renderMemories();
        renderEditorLists();
    }

    document.querySelectorAll(".editor-tab[data-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
            document.querySelectorAll(".editor-tab").forEach((item) => {
                item.classList.remove("active");
                item.setAttribute("aria-selected", "false");
            });
            document.querySelectorAll(".editor-panel").forEach((panel) => {
                panel.classList.remove("active");
            });

            tab.classList.add("active");
            tab.setAttribute("aria-selected", "true");
            byId(`tab-${tab.dataset.tab}`)?.classList.add("active");
        });
    });

    byId("add-location")?.addEventListener("click", () => {
        const name = byId("new-location-name")?.value.trim();
        const description = byId("new-location-description")?.value.trim();
        if (!name || !description) {
            setStatus("Please enter both a location name and description.");
            return;
        }

        config.regions = config.regions || [];
        config.regions.push({
            id: `land-${Date.now()}`,
            name,
            category: "New Discovery",
            description,
            discoveries: []
        });

        byId("new-location-name").value = "";
        byId("new-location-description").value = "";
        renderAll();
        setStatus("New land added. Select Save Changes to keep it.");
    });

    byId("add-memory")?.addEventListener("click", () => {
        const title = byId("new-memory-title")?.value.trim();
        const description = byId("new-memory-description")?.value.trim();
        if (!title || !description) {
            setStatus("Please enter both a memory title and description.");
            return;
        }

        config.memories = config.memories || [];
        config.memories.push({
            id: `memory-${Date.now()}`,
            title,
            description,
            date: new Date().toLocaleDateString(),
            symbol: "✧"
        });

        byId("new-memory-title").value = "";
        byId("new-memory-description").value = "";
        renderAll();
        setStatus("Memory added. Select Save Changes to keep it.");
    });

    byId("save-config")?.addEventListener("click", () => {
        config.identity = config.identity || {};
        config.theme = config.theme || {};
        config.settings = config.settings || {};

        config.identity.name = byId("edit-name")?.value.trim() || "ASANÉLIA";
        config.identity.subtitle = byId("edit-subtitle")?.value.trim() || "";
        config.identity.motto = byId("edit-motto")?.value.trim() || "";
        config.theme.background = byId("edit-theme")?.value || "#050912";
        config.settings.showMoon = byId("setting-show-moon")?.checked ?? true;
        config.settings.showStars = byId("setting-show-stars")?.checked ?? true;

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
            renderAll();
            setStatus("Your universe has been saved in this browser.");
        } catch (error) {
            setStatus("Could not save. Browser storage may be full or disabled.");
            console.error(error);
        }
    });

    byId("export-config")?.addEventListener("click", () => {
        const file = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "asanelia-universe.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        setStatus("Universe configuration exported.");
    });

    byId("import-config")?.addEventListener("click", () => {
        byId("import-file")?.click();
    });

    byId("import-file")?.addEventListener("change", async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const imported = JSON.parse(await file.text());
            if (
                !imported ||
                typeof imported !== "object" ||
                !imported.identity ||
                !Array.isArray(imported.regions) ||
                !Array.isArray(imported.memories)
            ) {
                throw new Error("This file is not a valid ASANÉLIA configuration.");
            }

            config = mergeConfig(originalConfig, imported);
            renderAll();
            setStatus("Configuration imported. Save Changes to keep it.");
        } catch (error) {
            setStatus(error.message || "Could not import this file.");
        }

        event.target.value = "";
    });

    byId("reset-config")?.addEventListener("click", () => {
        if (!window.confirm("Reset ASANÉLIA to its original configuration?")) return;

        config = clone(originalConfig);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (error) {
            console.warn("ASANÉLIA: Could not clear saved configuration.", error);
        }
        renderAll();
        setStatus("Original configuration restored.");
    });



    // Mobile navigation: hide on downward scroll, reveal on upward scroll.
    const siteHeader = document.querySelector(".main-header");
    let previousScrollY = window.scrollY;
    let scrollDirectionTicking = false;

    if (siteHeader) {
        window.addEventListener("scroll", () => {
            if (scrollDirectionTicking) return;
            scrollDirectionTicking = true;

            window.requestAnimationFrame(() => {
                const currentY = window.scrollY;
                const mobileView = window.matchMedia("(max-width: 820px)").matches;

                if (!mobileView || currentY < 40) {
                    siteHeader.classList.remove("header-hidden");
                } else if (currentY > previousScrollY + 4) {
                    siteHeader.classList.add("header-hidden");
                } else if (currentY < previousScrollY - 4) {
                    siteHeader.classList.remove("header-hidden");
                }

                previousScrollY = currentY;
                scrollDirectionTicking = false;
            });
        }, { passive: true });
    }

    // =========================================
    // INITIALIZE
    // =========================================

    const initialScreen = document.querySelector(".screen.active") || byId("home");
    if (initialScreen) {
        showScreen(initialScreen.id);
    }

    renderAll();

    if (
        "serviceWorker" in navigator &&
        (
            location.protocol === "https:" ||
            location.hostname === "localhost" ||
            location.hostname === "127.0.0.1"
        )
    ) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./service-worker.js").catch((error) => {
                console.error("ASANÉLIA: Service worker registration failed.", error);
            });
        });
    }
});

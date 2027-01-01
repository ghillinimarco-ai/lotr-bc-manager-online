
/* ==================================================
   CHARACTER ADVANCEMENT ENGINE
   Phase 11.2A - Pending advancement management
   ================================================== */

(function () {
    'use strict';

    const XP_STEP = 5;

    function xpValue(value) {
        const n = Number(value);

        return Number.isSafeInteger(n) && n >= 0
            ? n
            : 0;
    }

    // Company-chart exclusions: existing XP is retained for legacy saves.
    function ownPath(unit) {
        if (!unit || !unit.model) return false;
        const name = String(unit.model);
        if (/^(Son of Eorl|Wood Elf Sentinel|Iron Guard|Spectre|Werewolf|Crebain|Feral Uruk-hai|Uruk-hai Berserker|Morgul Stalker|Cave Troll|Bat Swarm|Warg Marauder|Mirkwood (Giant|Hunting) Spider|Dragon Cult Acolyte|Rhûnish War Drake|Half Troll|Goblin Hulk|Gundabad (Ogre|Berserker)|War Bat)(?:$| with )/i.test(name)) return true;
        return /^Watcher of Kârna/i.test(name) &&
            (/Twin Blades/i.test(name) || troopGear(unit).includes('Twin Blades'));
    }

    function pending(unit) {
        if (!unit || ownPath(unit)) return 0;

        if (
            Number.isSafeInteger(unit.advPending) &&
            unit.advPending >= 0
        ) {
            return unit.advPending;
        }

        // Compatibility with existing saved characters.
        return unit.lvUp ? 1 : 0;
    }

    function setPending(unit, value) {
        if (!unit) return 0;

               unit.advPending = xpValue(value);
        unit.advBonusPending = Math.min(xpValue(unit.advBonusPending),unit.advPending);
        unit.lvUp = unit.advPending > 0;

        if (!unit.lvUp) {
            delete unit.advTroopRoll;
            delete unit.advHeroRolls;
        }

        return unit.advPending;
    }

    // Imported campaign progress is already resolved: no retroactive rolls.
    function setInitialXP(a,unit,value){
        if(!a||a.customCompanyDraft!==true||!unit||!a.h.concat(a.t).includes(unit))return false;
        unit.xp=xpValue(value);
        unit.advBonusPending=0;
        setPending(unit,0);
        return true;
    }

    function confirmInitialCompany(a,write){
        if(!a||a.customCompanyDraft!==true||typeof write!=='function')return false;
        const units=a.h.concat(a.t);
        if(!units.some(u=>u.model)||units.some(u=>u.name&&!u.model))return false;
        if(window.BCLegality&&window.BCLegality.violations(a).length)return false;
        const old={...a};
        const oldUnits=units.map(u=>({...u}));
        for(const u of units)setInitialXP(a,u,xpValue(u.xp));
        delete a.customCompanyDraft;
        a.companyLocked=true;delete a.companyBaseline;
        let ok=false;
        try{ok=write()===true;}catch(e){ok=false;}
        if(!ok){
            for(const k of Object.keys(a))delete a[k];
            Object.assign(a,old);
            units.forEach((u,i)=>{for(const k of Object.keys(u))delete u[k];Object.assign(u,oldUnits[i]);});
        }
        return ok;
    }

    function updateXP(unit, value) {
        if (!unit) return 0;

        const previous = xpValue(unit.xp);
        const next = xpValue(value);
        if (ownPath(unit) && next >= previous) return 0;

        const previousLevel = Math.floor(previous / XP_STEP);
        const nextLevel = Math.floor(next / XP_STEP);

        const difference = nextLevel - previousLevel;

        const count = Math.max(
            0,
            pending(unit) + difference,
            Math.min(pending(unit),xpValue(unit.advBonusPending))
        );

        unit.xp = next;

        setPending(unit, count);

        return Math.max(0, difference);
    }

    function addXP(unit, amount) {
        if (!unit) return 0;

        return updateXP(
            unit,
            xpValue(unit.xp) + xpValue(amount)
        );
    }

    function addBonus(unit, amount) {
        if (!unit || ownPath(unit)) return 0;
        const n=xpValue(amount), total=pending(unit);
        if (!n || !Number.isSafeInteger(total+n)) return 0;
        unit.advBonusPending=Math.min(total,xpValue(unit.advBonusPending))+n;
        setPending(unit,total+n);
        return n;
    }

    function completeOne(unit) {
        const count = pending(unit);

        if (count === 0) return false;

        unit.advBonusPending=Math.max(0,xpValue(unit.advBonusPending)-1);
        setPending(unit, count - 1);

        return true;
    }

    function hasPending(armyData) {
        if (!armyData) return false;

        const heroes = Array.isArray(armyData.h)
            ? armyData.h
            : [];

        const troops = Array.isArray(armyData.t)
            ? armyData.t
            : [];

        return heroes.concat(troops).some(function (unit) {
            return unit &&
                (unit.model || unit.name) &&
                pending(unit) > 0;
        });
    }

    function totalPending(armyData) {
        if (!armyData) return 0;

        const heroes = Array.isArray(armyData.h)
            ? armyData.h
            : [];

        const troops = Array.isArray(armyData.t)
            ? armyData.t
            : [];

        return heroes.concat(troops).reduce(function (total, unit) {
            if (!unit || !(unit.model || unit.name)) {
                return total;
            }

            return total + pending(unit);
        }, 0);
    }

    /* HERO PROMOTION AND PATH SELECTION */

    function addUniqueSlot(slots, value) {
        if (!value || slots.includes(value)) return;

        const index = slots.indexOf('');

        if (index >= 0) {
            slots[index] = value;
        } else {
            slots.push(value);
        }
    }

    function applyInitialPath(hero, path) {
        if (!Object.keys(D.paths).includes(path)) {
            return false;
        }

        hero.path = path;

        const action = 'Heroic ' + path;

        if (D.heroic.includes(action)) {
            addUniqueSlot(hero.g.ha, action);
        }

        if (path === 'Channeling') {
            const spell = D.spells.find(function (value) {
                return value.startsWith('Wither (');
            });

            if (spell) {
                addUniqueSlot(hero.g.spl, spell);
            }
        }

        return true;
    }

    function buildPromotedHero(unit, path, consumeAdvance, rank) {
        if (!unit || !unit.model || ownPath(unit) ||
            (consumeAdvance && pending(unit) === 0)) return null;
        const hero = Object.assign(newH(), unit);

        hero.rank = rank || '';
        hero.pre = 0;
        
        hero.mod = Array.from({length: 9}, function (_, i) {
            return Number(
                Array.isArray(unit.mod) ? unit.mod[i] : 0
            ) || 0;
        });

        hero.mfw = [1, 1, 1];
        hero.g = mk(HS);

        Object.keys(HS).forEach(function (key) {
            const old = unit.g && unit.g[key];

            if (!Array.isArray(old)) return;

            const values = old.filter(Boolean);

            while (values.length < HS[key][1]) {
                values.push('');
            }

            hero.g[key] = values;
        });

        if (!applyInitialPath(hero, path)) {
            return null;
        }

        if(consumeAdvance)hero.advBonusPending=Math.max(0,xpValue(unit.advBonusPending)-1);
        setPending(
            hero,
            pending(unit) - (consumeAdvance ? 1 : 0)
        );

        delete hero.bt;
        hero.bx = [];
        hero.kl = 0;
        delete hero.advTroopRoll;
        return hero;
    }

    function promoteToHero(unit, path, consumeAdvance, rank) {
        const index = S.t.indexOf(unit);
        if (index < 0 || (rank && !rankAllowed(S,unit,rank))) return false;
        const hero = buildPromotedHero(unit, path, consumeAdvance, rank);
        if (!hero) return false;
        const oldHeroes = S.h.slice();
        const oldTroops = S.t.slice();
        const oldDirty = S.tDirty;

        let position = S.h.findIndex(emp);

        if (position < 0) {
            position = S.h.length;
            S.h.push(hero);
        } else {
            S.h[position] = hero;
        }

        S.t.splice(index, 1);
        S.tDirty = true;
        const oldEvents=S.campaignEvents;
        if(S.customCompanyDraft!==true&&window.BCHistory)BCHistory.record(S,'hero',[hero],'Path of '+path);

        if (!save()) {
            S.campaignEvents=oldEvents;
            S.h = oldHeroes;
            S.t = oldTroops;
            S.tDirty = oldDirty;

            toast('Promozione non salvata. Riprova.');
            return false;
        }

        Object.keys(OP).forEach(function (key) {
            if (
                key.startsWith('t.') ||
                key.startsWith('h.' + position + '.')
            ) {
                delete OP[key];
            }
        });

        tab = 'h';
        render();
        scrollTo(0, 0);

        if(S.customCompanyDraft!==true)celebrateAdvancement('Un nuovo eroe!', hero, 'Path of '+path+' · Might, Will e Fate: 1');
        toast('Promozione a eroe completata!');

        return true;
    }

    function openHeroPromotion(unit, consumeAdvance) {
        if (!unit || !unit.model) {
            toast('Seleziona prima il profilo base.');
            return;
        }

        if (ownPath(unit)) {toast('On Their Own Path: promozione non consentita.');return;}
        const armyData = S;
        const previous = document.getElementById('bcPathModal');

        if (previous) previous.remove();

        const overlay = document.createElement('div');

        overlay.className = 'mdl';
        overlay.id = 'bcPathModal';

        const options = Object.keys(D.paths).map(function (path) {
            return '<option value="' + esc(path) + '">' +
                'Path of ' + esc(path) +
                '</option>';
        }).join('');

        overlay.innerHTML =
            '<div class="mb" role="dialog" aria-modal="true">' +
            '<h3>Promozione a eroe</h3>' +
            '<p>' + esc(unit.name || unit.model) + '</p>' +
            '<label>Scegli il Path del tuo eroe</label>' +
            '<select id="bcHeroPath">' +
            '<option value="">Seleziona un Path</option>' +
            options +
            '</select>' +
            '<p>+1 Might · +1 Will · +1 Fate</p>' +
            '<div>' +
            '<button class="btn" data-path-action="cancel">Annulla</button>' +
            '<button class="btn pri" data-path-action="confirm">Conferma promozione</button>' +
            '</div></div>';

        overlay.addEventListener('click', function (event) {
            event.stopPropagation();

            const button = event.target.closest('[data-path-action]');

            if (!button) return;

            if (button.dataset.pathAction === 'cancel') {
                overlay.remove();
                return;
            }

            const path = overlay.querySelector('#bcHeroPath').value;

            if (!path) {
                toast('Seleziona un Path.');
                return;
            }

            if (S !== armyData || !S.t.includes(unit)) {
                overlay.remove();
                toast('Personaggio non disponibile.');
                return;
            }

            if (promoteToHero(unit, path, consumeAdvance)) {
                overlay.remove();
            }
        });

        document.body.appendChild(overlay);
    }


    

    /* TROOP ADVANCEMENT ENGINE */

    function troopGear(unit) {
        return (unit.g.bw || [])
            .concat(unit.g.aw || [])
            .filter(Boolean);
    }

    function modelMatches(model, source) {
        const name = String(model).toLowerCase();
        const base = String(source).toLowerCase();

        return name === base ||
            name.startsWith(base + ' with ') ||
            (
                base === 'galadhrim warrior' &&
                name.startsWith(base + ' elven spear')
            );
    }

    function getTroopPromotions(unit) {
        const rules = BCPromotionData[S.bc] || [];
        const gear = troopGear(unit);

        const company = D.bcs.find(function (b) {
            return b.id === S.bc;
        });

        const models = company ? company.models : [];
        const options = [];
        const unresolved = [];

        rules.forEach(function (rule) {
            const [source, required, target, granted = []] = rule;

            if (!modelMatches(unit.model, source)) return;

            if (!required.every(function (item) {
                return gear.includes(item);
            })) return;

            if (granted.length && granted.every(function (item) {
                return gear.includes(item);
            })) return;

            let candidates = models.filter(function (model) {
                return modelMatches(model, target);
            });

            // Explicit promotion allowed by the Mirkwood chart.
            if (
                S.bc === 'Mirkwood' &&
                target === 'Fell Warg' &&
                D.profiles[target]
            ) {
                candidates = [target];
            }

            candidates = candidates.filter(function (model) {
                return Array.isArray(D.profiles[model]) &&
                    (
                        Array.isArray(D.bwbase[model]) ||
                        model === 'Fell Warg'
                    );
            });

            if (!candidates.length) {
                unresolved.push(target);
                return;
            }

            candidates.forEach(function (model) {
                const base = (D.bwbase[model] || []).slice();

                granted.forEach(function (item) {
                    if (!base.includes(item)) base.push(item);
                });

                if (model === unit.model && !granted.length) return;

                const key = model + '|' + granted.join('|');

                if (options.some(function (item) {
                    return item.key === key;
                })) return;

                options.push({
                    key,
                    model,
                    base,
                    granted
                });
            });
        });

        return {options, unresolved};
    }

    function finishTroop(unit, change) {
        if (!S.t.includes(unit) || pending(unit) === 0) {
            return false;
        }

        const previous = Object.assign({}, unit);
        const oldDirty = S.tDirty;

        if (typeof change === 'function') {
            change();
        }

        completeOne(unit);
        delete unit.advTroopRoll;

        S.tDirty = true;

        if (!save()) {
            Object.keys(unit).forEach(function (key) {
                delete unit[key];
            });

            Object.assign(unit, previous);
            S.tDirty = oldDirty;

            toast('Avanzamento non salvato. Riprova.');
            return false;
        }

        render();

        return true;
    }

    // Build the exact replacement once for both the eligibility preview and the commit.
    function troopPromotionPreview(unit, option) {
            const base = option.base.slice();

            // Retain gear only when the destination profile or one of its
            // available loadouts explicitly supports it. Royal Guard throwing
            // spears are additionally confirmed by the progression chart.
            const family = option.model.split(/ with /i)[0];
            const company = D.bcs.find(b => b.id === S.bc);
            const legal = new Set(base);
            ((company && company.models) || []).filter(m => modelMatches(m,family))
                .forEach(m => (D.bwbase[m] || []).forEach(item => legal.add(item)));
            if (/^Rohan Royal Guard$/i.test(family)) legal.add('Throwing Spear');
            if (family === 'Ranger of Ithilien') legal.add('Spear');
            const additional = [...new Set(troopGear(unit))]
                .filter(item => legal.has(item) && !base.includes(item));
            // Do not retain replaced armour, weapons or mounts implicitly.
            const replaced = item => {
                if (/Armour$/i.test(item)) return base.some(v=>/Armour$/i.test(v));
                if (/Horse$|Warg$|Steed$|Goat$/i.test(item))
                    return base.some(v=>/Horse$|Warg$|Steed$|Goat$/i.test(v));
                return false;
            };
            const retained = additional.filter(item => !replaced(item));
            additional.splice(0,additional.length,...retained);

            while (base.length < TS.bw[1]) {
                base.push('');
            }

            while (additional.length < TS.aw[1]) {
                additional.push('');
            }

            return Object.assign({},unit,{model:option.model,g:{...unit.g,bw:base,aw:additional}});
    }

    // Warrior Progression (p.9) and Wargear Limits (p.23, Community Edition Beta 1.0).
    // No reroll: a promotion that would worsen a composition limit is not an available choice.
    function troopPromotionAvailability(unit) {
        const {options,unresolved}=getTroopPromotions(unit);
        const allowed=[],blocked=[];
        for(const option of options){
            const violations=window.BCLegality?window.BCLegality.replacement(S,unit,troopPromotionPreview(unit,option)):[];
            if(violations.length)blocked.push({option,violations});
            else allowed.push(option);
        }
        return {options:allowed,blocked,unresolved};
    }

    function troopImprovementAvailable(unit,result=troopPromotionAvailability(unit)){
        return [4,5].includes(unit.advTroopRoll)&&!result.options.length&&!result.unresolved.length;
    }

    function applyTroopPromotion(unit, option) {
            const preview=troopPromotionPreview(unit,option);
            if(window.BCLegality){const violations=window.BCLegality.replacement(S,unit,preview);if(violations.length){infoBox(['Promozione non consentita',...violations.map(v=>v.label+' '+v.n+'/'+v.max)]);return false}}
            const {bw:base,aw:additional}=preview.g;
            const oldModel=window.BCLegality?.profileLabel?.(S,unit)||unit.model;
            const ok=finishTroop(unit, function () {
            unit.model = option.model;

            unit.g = Object.assign({}, unit.g, {
                bw: base,
                aw: additional
            });

            unit.bwa = 1;
            delete unit.bt;
        });
        if(ok&&window.BCHistory){const old=S.campaignEvents;BCHistory.record(S,'promotion',[unit],oldModel+' → '+(window.BCLegality?.profileLabel?.(S,unit)||unit.model));if(!save()){S.campaignEvents=old;toast('Evento promozione non salvato.')}}
        return ok;
    }

    function improveTroop(unit) {
        if(!troopImprovementAvailable(unit))return false;
        return finishTroop(unit, function () {
            const mod = Array.from({length: 9}, function (_, i) {
                return Number(
                    Array.isArray(unit.mod) ? unit.mod[i] : 0
                ) || 0;
            });

            const base = D.profiles[unit.model];

            [7, 8].forEach(function (index) {
                if (
                    base &&
                    Number.isFinite(base[index]) &&
                    base[index] - mod[index] > 3
                ) {
                    mod[index]++;
                }
            });

            unit.mod = mod;
        });
    }

    function openTroopAdvancement(unit) {
        if (!unit || pending(unit) === 0) return;

        if (!unit.model) {
            toast('Seleziona prima il profilo base.');
            return;
        }

        if (unit.inj) {
            toast('Risolvi prima le ferite del personaggio.');
            return;
        }

        const armyData = S;
        const previous = document.getElementById('bcTroopModal');

        if (previous) previous.remove();

        const overlay = document.createElement('div');

        overlay.className = 'mdl';
        overlay.id = 'bcTroopModal';

        const roll = unit.advTroopRoll;
        const validRoll = Number.isInteger(roll) &&
            roll >= 1 && roll <= 6;

        const result = troopPromotionAvailability(unit);
        const options = result.options;

        let html =
            '<div class="mb" role="dialog" aria-modal="true">' +
            '<section class="bc-advance-header"><h3>✦ Avanzamento truppa ✦</h3>' +
            '<strong class="bc-advance-name">' + esc(unit.name || unit.model) + '</strong>' +
            '<button type="button" class="btn bc-modal-close" data-troop-advance="cancel" aria-label="Chiudi">×</button></section>' +
            '<div class="bc-advance-ribbon">' + pending(unit) + ' in attesa</div>';

        function button(action, label, primary) {
            return '<button class="btn' +
                (primary ? ' pri' : '') +
                '" data-troop-advance="' + esc(action) + '">' +
                esc(label) + '</button>';
        }

        if (!validRoll) {
            html +=
                '<label>Inserisci il risultato del D6</label>' +
                '<select id="bcTroopRoll">' +
                '<option value="">Seleziona risultato</option>' +
                [1,2,3,4,5,6].map(function (n) {
                    return '<option value="' + n + '">' +
                        n + '</option>';
                }).join('') +
                '</select><p>' +
                button('roll', 'Conferma tiro', true) +
                '</p>';
        } else {
            html += '<p>Risultato del D6: <b>' + roll + '</b></p>';

            if (roll <= 3) {
                html += '<p>Nessun cambiamento.</p>' +
                    button('none', 'Concludi avanzamento', true);
            } else {
                if (roll === 6) {
                    html += '<p>' +
                        button('hero', 'Promuovi a eroe', true) +
                        '</p>';
                }

                options.forEach(function (option, index) {
                    const configured=window.BCLegality?.profileLabel?.(S,{model:option.model,g:{bw:option.base,aw:[]}})||option.model;
                    const label = configured!==option.model?configured:option.model+
                        (option.granted.length?' + '+option.granted.join(', '):'');

                    html += '<section class="bc-troop-option">' +
                        button('promotion:' + index, label, true) +
                        '<p style="font-size:12px">Wargear base: ' +
                        esc(option.base.join(', ') || 'Nessuno') +
                        '</p></section>';
                });

                if(result.blocked.length){
                    html+='<section class="bc-troop-option"><p><b>Promozioni non disponibili per i limiti della compagnia</b></p>'+
                        result.blocked.map(({option,violations})=>'<p>'+esc(option.model)+': '+esc(violations.map(v=>v.label+' '+v.n+'/'+v.max).join(' · '))+'</p>').join('')+
                        '</section>';
                }

                if (result.unresolved.length) {
                    html += '<p>Profili da verificare: ' +
                        esc(result.unresolved.join(', ')) +
                        '</p>';
                }

                if (troopImprovementAvailable(unit,result)) {
                    html +=
                        '<p>Nessuna promozione consentita. Il tiro resta '+roll+': applica il miglioramento di Courage e Intelligence (+1 ciascuna, entro i limiti delle caratteristiche).</p>' +
                        button(
                            'improve',
                            'Migliora Courage e Intelligence',
                            true
                        );
                }
            }
        }

        html += '<section class="bc-advance-footer"></section></div>';

        overlay.innerHTML = html;

        overlay.addEventListener('click', function (event) {
            event.stopPropagation();

            const btn = event.target.closest('[data-troop-advance]');

            if (!btn) return;

            const action = btn.dataset.troopAdvance;

            if (action === 'cancel') {
                overlay.remove();
                return;
            }

            if (
                S !== armyData ||
                !S.t.includes(unit) ||
                pending(unit) === 0 ||
                unit.inj
            ) {
                overlay.remove();
                toast('Personaggio non disponibile.');
                return;
            }

            if (action === 'roll') {
                const value = Number(
                    overlay.querySelector('#bcTroopRoll').value
                );

                if (!Number.isInteger(value) || value < 1 || value > 6) {
                    toast('Seleziona un risultato da 1 a 6.');
                    return;
                }

                if(window.__tutChapter==='advancement'&&value!==6){toast('Per questa prova scegli 6.');return;}
                unit.advTroopRoll = value;

                if (!save()) {
                    delete unit.advTroopRoll;
                    toast('Risultato non salvato. Riprova.');
                    return;
                }

                openTroopAdvancement(unit);
                return;
            }

            if (action === 'hero' && roll === 6) {
                overlay.remove();
                openHeroPromotion(unit, true);
                return;
            }

            if (action === 'none' && roll <= 3 && validRoll) {
                if (finishTroop(unit)) {
                    overlay.remove();
                    toast('Avanzamento concluso.');
                }

                return;
            }

            if (action === 'improve' && [4,5].includes(roll)) {
                if(!troopImprovementAvailable(unit)){openTroopAdvancement(unit);return;}
                if (improveTroop(unit)) {
                    overlay.remove();
                    celebrateAdvancement('Avanzamento!', unit, 'Courage e Intelligence aggiornati');
                    toast('Caratteristiche aggiornate.');
                }

                return;
            }

            if (action.startsWith('promotion:') && roll >= 4) {
                const index = Number(action.split(':')[1]);
                const option = options[index];

                if (!option) return;
                // Recheck the live roster before committing; reopen if a limit changed.
                const live=troopPromotionAvailability(unit).options.find(o=>o.key===option.key);
                if(!live){openTroopAdvancement(unit);return;}

                if (applyTroopPromotion(unit, live)) {
                    overlay.remove();
                    celebrateAdvancement('Promozione!', unit, option.model);
                    toast('Promozione completata!');
                }
            }
        });

        document.body.appendChild(overlay);
        if(window.BCDice)window.BCDice.attach(overlay,[{selector:'#bcTroopRoll',count:1}]);
    }

    /* HERO CHARACTERISTIC LIMITS — phase 11.4B */

    const HERO_STATS = ['Mv','Fv','Sv','S','D','A','W','C','I'];
    const HERO_RESOURCES = ['Might','Will','Fate'];

    function heroStatPlan(unit, stat, delta) {
        const data = window.BCAdvancementData;
        const path = data.paths[unit.path];
        const profile = D.profiles[unit.model];
        const index = HERO_STATS.indexOf(stat);
        const resource = HERO_RESOURCES.indexOf(stat);
        const lower = ['Sv','C','I'].includes(stat);

        if (!path || !Array.isArray(profile) ||
            (index < 0 && resource < 0) ||
            !Number.isInteger(delta) || !delta ||
            (lower ? delta > 0 : delta < 0)) return null;

        const base = resource >= 0 ? 1 : profile[index];
        const values = resource >= 0 ? unit.mfw : unit.mod;
        if (!Array.isArray(values) || !Number.isFinite(base)) return null;
        const slot = resource >= 0 ? resource : index;
        const offset = Number(values[slot] || 0);
        if (!Number.isSafeInteger(offset)) return null;
        const current = resource >= 0 ? offset :
            base + (lower ? -offset : offset);
        // A zero Shoot Value denotes a model without a shooting value.
        if (lower && current <= 0) return null;

        const limits = [data.globalLimits[stat], path.limits[stat]];
        if (stat === 'Will' && path.globalWillMax) {
            limits[0] = {absolute: path.globalWillMax};
        }
        // Movement has no permitted increase unless the Path defines one.
        if (!limits[1]) return null;
        const bounds = limits.filter(Boolean).map(function (limit) {
            return Number.isFinite(limit.absolute) ? limit.absolute :
                base + limit.relative;
        });
        if (!bounds.length || bounds.some(b => !Number.isFinite(b))) return null;
        const maximum = lower ? Math.max(...bounds) : Math.min(...bounds);
        const next = lower ? Math.max(maximum, current + delta) :
            Math.min(maximum, current + delta);
        if (lower ? next >= current : next <= current) return null;
        // A +2 Will result may reach the cap without exceeding it.
        return {stat, current, next, maximum, slot,
            field: resource >= 0 ? 'mfw' : 'mod',
            value: resource >= 0 ? next : (lower ? base-next : next-base)};
    }

    function applyHeroStat(unit, stat, delta) {
        const plan = heroStatPlan(unit, stat, delta);
        if (!plan) return false;
        const values = unit[plan.field].slice();
        values[plan.slot] = plan.value;
        unit[plan.field] = values;
        return true;
    }

    /* HERO ADVANCEMENT OPTIONS — phase 11.4C-D */

    // Celebration only after a successfully saved positive advancement.
    function celebrateAdvancement(title, unit, subtitle) {
        if (window.__tutOpen) return;
        try {
            const previous = document.getElementById('bcAdvanceCelebration');
            if (previous) previous.remove();
            const overlay = document.createElement('div');
            overlay.id = 'bcAdvanceCelebration';
            overlay.className = 'mdl bc-advance-celebration';
            overlay.innerHTML = '<div class="mb" role="dialog" aria-modal="true" aria-labelledby="bcAdvanceTitle">' +
                '<div class="bc-advance-emblem" aria-hidden="true">✦</div>' +
                '<h3 id="bcAdvanceTitle">'+esc(title)+'</h3>'+
                '<p><b>'+esc(unit.name||unit.model)+'</b></p>'+
                '<p>'+esc(subtitle||'')+'</p>'+
                '<button type="button" class="btn pri">Continua</button></div>';
            overlay.addEventListener('click', e=>{
                e.stopPropagation();
                if (e.target.closest('button')) overlay.remove();
            });
            document.body.appendChild(overlay);
            overlay.querySelector('button').focus();
        } catch (e) { console.warn('[ADV celebration]',e); }
    }

    // Group level-up announcements from normal and bonus battle XP.
    let levelUpQueue = new Set();
    function showLevelUpNotice(units) {
        const list = (Array.isArray(units) ? units : [units]).filter(Boolean);
        if (!list.length) return;
        if(window.BCBattleTransactionActive?.notices){list.forEach(u=>window.BCBattleTransactionActive.notices.add(u));return;}
        if(window.__tutFull)return;
        if (window.__tutOpen) {
            infoBox(list.map(u=>'Attenzione: '+(u.name||u.model)+' è salito di livello'));
            return;
        }
        const previous = document.getElementById('bcLevelUpNotice');
        if (!previous) levelUpQueue = new Set();
        list.forEach(u=>levelUpQueue.add(u));
        if (previous) previous.remove();
        const overlay = document.createElement('div');
        overlay.id = 'bcLevelUpNotice';
        overlay.className = 'mdl bc-advance-celebration';
        overlay.innerHTML = '<div class="mb" role="dialog" aria-modal="true" aria-labelledby="bcLevelUpTitle" style="max-height:85vh;overflow:auto">'+
            '<div class="bc-advance-emblem" aria-hidden="true">✦</div>'+
            '<h3 id="bcLevelUpTitle">Nuovi avanzamenti!</h3>'+
            Array.from(levelUpQueue).map(u=>'<p><b>'+esc(u.name||u.model)+'</b><br>'+pending(u)+' '+(pending(u)===1?'avanzamento disponibile':'avanzamenti disponibili')+'</p>').join('')+
            '<p>Tocca gli scudi lampeggianti sulle schede per risolverli.</p>'+
            '<button type="button" class="btn pri">Continua</button></div>';
        overlay.addEventListener('click',e=>{
            e.stopPropagation();
            if(e.target.closest('button')){overlay.remove();levelUpQueue.clear();}
        });
        document.body.appendChild(overlay);
        overlay.querySelector('button').focus();
    }

    function showPendingAdvancementsNotice() {
        if (document.getElementById('bcPendingAdvancements')) return;
        const overlay = document.createElement('div');
        overlay.id='bcPendingAdvancements';
        overlay.className='mdl';
        overlay.innerHTML='<div class="mb" role="alertdialog" aria-modal="true" aria-labelledby="bcPendingTitle" aria-describedby="bcPendingText">'+
            '<h3 id="bcPendingTitle">Avanzamenti pendenti</h3>'+
            '<p id="bcPendingText">Non puoi iniziare una nuova battaglia. Risolvi prima gli avanzamenti: tocca gli scudi lampeggianti sulle schede degli eroi e delle truppe.</p>'+
            '<button type="button" class="btn pri">Ho capito</button></div>';
        overlay.addEventListener('click',e=>{
            e.stopPropagation();
            if(e.target.closest('button'))overlay.remove();
        });
        document.body.appendChild(overlay);
        overlay.querySelector('button').focus();
    }

    function spellName(value) {
        return String(value).replace(/\s*\([^()]*,\s*\d+\+\)$/, '');
    }

    const heroStatNames=Object.freeze({Mv:'Movement',Fv:'Fight Value',Sv:'Shoot Value',S:'Strength',D:'Defence',A:'Attack',W:'Wound',C:'Courage',I:'Intelligence',Might:'Might',Will:'Will',Fate:'Fate'});
    function heroStatName(stat){return heroStatNames[stat]||stat;}

    function heroOptions(unit, roll) {
        const data = window.BCAdvancementData;
        const path = data.paths[unit.path];
        const entry = path && path.rolls[String(roll)];
        if (!entry || !unit.g) return [];
        const out = [];
        const used = key => (unit.g[key] || []).filter(Boolean);
        const statOption = (stat, delta, keep) => {
            const plan = heroStatPlan(unit, stat, delta);
            if (plan) out.push({
                type: 'stat', stat, delta, keep: !!keep,
                label: heroStatName(stat) + ': ' + plan.current + ' → ' + plan.next
            });
        };
        const slotOption = (field, value, label) => {
            if (!used(field).includes(value))
                out.push({type:'slot', field, value, label:label || value});
        };
        const group = kind => {
            if (kind === 'minor' && used('mn').length < path.minorMax) {
                D.minor.forEach(value => slotOption('mn',value,'Regola minore: '+value));
            }
            if (kind === 'heroic' && Number.isInteger(path.heroicMax)) {
                const total = new Set(data.heroicUniversalActions.concat(used('ha'))).size;
                if (total < path.heroicMax)
                    D.heroic.forEach(value => slotOption('ha',value,'Azione: '+value));
            }
            if (kind === 'spellAdd') {
                const names = used('spl').map(spellName);
                D.spells.filter(value => !names.includes(spellName(value)))
                    .forEach(value => slotOption('spl',value,'Incantesimo: '+value));
            }
            if (kind === 'spellImprove') {
                used('spl').forEach(value => {
                    const match = value.match(/(\d+)\+\)$/);
                    if (match && Number(match[1]) > 2) {
                        const next = value.replace(/\d+\+\)$/, (Number(match[1])-1)+'+)');
                        out.push({type:'spellImprove', value, next, label:value+' → '+next});
                    }
                });
            }
        };
        if (entry.type === 'statChoice')
            entry.options.forEach(o => statOption(o.stat,o.delta,Number(roll)===5));
        if (entry.type === 'choice') entry.options.forEach(group);
        if (entry.type === 'pathRule') {
            slotOption('sp',entry.rule);
            if (entry.allowCompanyUpgrade && !used('cu').length) {
                const company = D.bcs.find(b => b.id === S.bc);
                // Restricted upgrades require a separate eligibility review.
                ((company && company.comp) || []).filter(v => !/\bonly\b/i.test(v))
                    .forEach(value => slotOption('cu',value,'Upgrade compagnia: '+value));
            }
        }
        (entry.alternatives || []).forEach(o => {
            if (o.stat) statOption(o.stat,o.delta,o.keepOtherRoll);
            else if (o.type === 'specialRule') slotOption('sp',o.rule);
            else if (o.type === 'multiStat') {
                const applicable = o.options.filter(x => heroStatPlan(unit,x.stat,x.delta));
                if (applicable.length) out.push({type:'multiStat',options:applicable,
                    keep:!!o.keepOtherRoll,label:'Migliora '+applicable.map(x=>heroStatName(x.stat)).join(' e ')});
            } else group(o.type);
        });
        return out;
    }

    function applyHeroOption(unit, option, detail) {
        if (option.type === 'stat') return applyHeroStat(unit,option.stat,option.delta);
        if (option.type === 'multiStat') {
            let changed = false;
            option.options.forEach(o => {if (applyHeroStat(unit,o.stat,o.delta)) changed=true;});
            return changed;
        }
        if (option.type === 'slot') {
            const slots = (unit.g[option.field] || []).slice();
            if (slots.includes(option.value)) return false;
            addUniqueSlot(slots,option.value);
            unit.g = Object.assign({},unit.g,{[option.field]:slots});
            if (['Combat Synergy (X)','Poisoned Attacks (X)'].includes(option.value) ||
                option.value.startsWith('Fury (X)')) {
                if (!detail || !detail.trim()) return false;
                unit.advDetails=Object.assign({},unit.advDetails,{[option.value]:detail.trim()});
            }
            return true;
        }
        if (option.type === 'spellImprove') {
            const slots = unit.g.spl.slice();
            const index = slots.indexOf(option.value);
            if (index < 0) return false;
            slots[index] = option.next;
            unit.g=Object.assign({},unit.g,{spl:slots});
            if(unit.advDetails && unit.advDetails[option.value]){
                unit.advDetails=Object.assign({},unit.advDetails,{[option.next]:unit.advDetails[option.value]});
                delete unit.advDetails[option.value];
            }
            return true;
        }
        return false;
    }

    function heroRollState(unit) {
        const r = unit.advHeroRolls;
        if (!r || r.path !== unit.path || !Array.isArray(r.values) ||
            ![1,2].includes(r.values.length) ||
            !r.values.every(v=>v===null||(Number.isInteger(v)&&v>=2&&v<=12)))
            return {path:unit.path,values:[null,null]};
        const values=r.values.slice();
        // Old saves may contain equal totals. Keep the first; only the second must be repeated.
        if(values.length===2&&values[0]!==null&&values[0]===values[1])values[1]=null;
        const used=values.length===1&&Number.isInteger(r.used)&&r.used>=2&&r.used<=12?r.used:null;
        if(used!==null&&values[0]===used)values[0]=null;
        return {path:r.path,values,...(used!==null?{used}: {})};
    }

    function distinctHeroRolls(values,excluded=[]){
        return Array.isArray(values)&&[1,2].includes(values.length)&&values.every(v=>Number.isInteger(v)&&v>=2&&v<=12)&&new Set(values).size===values.length&&!values.some(v=>excluded.includes(v));
    }

    // The native selects remain authoritative; the visual dice keys mirror their disabled options.
    function syncHeroRollChoices(overlay,state){
        if(state.values.length!==2&&!state.used)return;
        const selects=state.values.map((_,i)=>overlay.querySelector('#bcHeroRoll'+i));
        const values=selects.map((select,i)=>select?Number(select.value)||null:state.values[i]);
        selects.forEach((select,i)=>{
            if(!select)return;
            for(const option of select.options)option.disabled=!!option.value&&Number(option.value)===(state.values.length===2?values[1-i]:state.used);
            select._bcSyncRoll?.();
        });
    }

    function commitHeroChange(unit, mutate) {
        if (!S.h.includes(unit) || pending(unit)===0) return false;
        const before=Object.assign({},unit);
        if (!mutate() || !save()) {
            Object.keys(unit).forEach(k=>delete unit[k]);
            Object.assign(unit,before);
            toast('Avanzamento non applicato o non salvato.');
            return false;
        }
        render();
        return true;
    }

    // Long choice lists live in a dedicated view of the same modal. The
    // original option index is retained regardless of grouping or filtering.
    function heroChoiceCategory(o){
        if(o.type==='spellImprove')return 'Miglioramento incantesimi';
        if(o.type==='slot')return ({spl:'Incantesimi',mn:'Regole minori',sp:'Regole speciali',cu:'Upgrade di compagnia',ha:'Azioni eroiche'})[o.field]||'Altri miglioramenti';
        return 'Caratteristiche';
    }
    function heroChoiceLabel(o,keepOther){
        return o.label+(o.keep&&keepOther?' (+ altro tiro)':'');
    }
    function heroChoiceMarkup(options,i,keepOther){
        const radio=(o,j)=>'<label class="bc-hero-option"><input type="radio" name="bcHeroOption'+i+'" data-hero-choice="'+i+'" value="'+j+'"><span>'+esc(heroChoiceLabel(o,keepOther))+'</span></label>';
        const input='<input type="hidden" id="bcHeroChoice'+i+'" value="">';
        const start='<section class="bc-hero-options" role="group" aria-label="Scegli avanzamento">';
        if(options.length<=4)return {main:start+input+options.map(radio).join('')+'</section>',menu:''};
        const groups=new Map();
        options.forEach((o,j)=>{const category=heroChoiceCategory(o);if(!groups.has(category))groups.set(category,[]);groups.get(category).push(radio(o,j));});
        const title=groups.size===1?[...groups.keys()][0]:'Scegli miglioramento';
        const main=start+input+'<button type="button" class="btn bc-hero-menu-open" data-hero-menu="open" data-hero-menu-index="'+i+'" aria-expanded="false" aria-controls="bcHeroMenu'+i+'"><span>'+esc(title)+'</span><span class="bc-hero-menu-count">'+options.length+' opzioni ›</span></button><p class="bc-hero-menu-summary" id="bcHeroSummary'+i+'" aria-live="polite">Nessuna opzione selezionata</p></section>';
        const menu='<section class="bc-hero-choice-view" id="bcHeroMenu'+i+'" data-hero-menu-view="'+i+'" hidden aria-label="'+esc(title)+'">'+
            '<section class="bc-hero-menu-header"><button type="button" class="btn" data-hero-menu="back" data-hero-menu-index="'+i+'">‹ Indietro</button><h3>'+esc(title)+'</h3></section>'+
            '<label class="bc-hero-menu-search-label">Cerca per nome<input type="search" data-hero-menu-search="'+i+'" placeholder="Cerca…" autocomplete="off"></label>'+
            '<p class="bc-hero-menu-status" aria-live="polite">'+options.length+' opzioni disponibili</p>'+
            '<section class="bc-hero-options bc-hero-menu-list" role="radiogroup" aria-label="Scegli avanzamento">'+
            Array.from(groups,([name,items])=>'<section class="bc-hero-menu-category"><h4>'+esc(name)+'</h4>'+items.join('')+'</section>').join('')+
            '</section><section class="bc-hero-menu-footer"><button type="button" class="btn pri" data-hero-menu="use" data-hero-menu-index="'+i+'" disabled>Usa selezione</button></section></section>';
        return {main,menu};
    }
    function bindHeroChoiceMenus(overlay,available,state){
        const panel=overlay.querySelector('.mb');
        let active=null,previousScroll=0,opener=null;
        function filter(view){
            const q=view.querySelector('[data-hero-menu-search]').value.trim().toLocaleLowerCase();
            let count=0;
            view.querySelectorAll('.bc-hero-menu-category').forEach(group=>{
                let visible=0;
                group.querySelectorAll('.bc-hero-option').forEach(row=>{
                    row.hidden=!row.textContent.toLocaleLowerCase().includes(q);
                    if(!row.hidden){visible++;count++;}
                });
                group.hidden=!visible;
            });
            view.querySelector('.bc-hero-menu-status').textContent=count?count+' opzioni disponibili':'Nessun risultato';
        }
        function close(){
            if(!active)return;
            active.hidden=true;active=null;delete panel.dataset.heroMenuActive;
            opener.setAttribute('aria-expanded','false');
            opener.focus({preventScroll:true});panel.scrollTop=previousScroll;opener=null;
        }
        overlay.addEventListener('input',e=>{
            if(active&&e.target.matches('[data-hero-menu-search]')){e.stopPropagation();filter(active);}
        });
        overlay.addEventListener('change',e=>{
            if(active&&e.target.matches('[data-hero-choice]')&&active.contains(e.target)){
                // Do not change the main choice until the submenu is confirmed.
                active.querySelector('[data-hero-menu="use"]').disabled=false;
            }
        });
        overlay.addEventListener('click',e=>{
            const b=e.target.closest('[data-hero-menu]');if(!b)return;
            e.stopPropagation();
            const i=Number(b.dataset.heroMenuIndex),action=b.dataset.heroMenu;
            const view=overlay.querySelector('#bcHeroMenu'+i),choice=overlay.querySelector('#bcHeroChoice'+i);
            if(!view||!choice||!available[i])return;
            if(action==='open'&&!active){
                opener=b;previousScroll=panel.scrollTop;active=view;
                view.querySelector('[data-hero-menu-search]').value='';
                view.querySelectorAll('[data-hero-choice]').forEach(r=>r.checked=choice.value!==''&&r.value===choice.value);
                view.querySelector('[data-hero-menu="use"]').disabled=choice.value==='';
                filter(view);view.hidden=false;panel.dataset.heroMenuActive=String(i);
                b.setAttribute('aria-expanded','true');panel.scrollTop=0;
                view.querySelector('[data-hero-menu="back"]').focus({preventScroll:true});return;
            }
            if(view!==active)return;
            if(action==='back'){close();return;}
            if(action==='use'){
                const selected=view.querySelector('[data-hero-choice]:checked');
                const option=selected&&available[i][Number(selected.value)];if(!option)return;
                choice.value=selected.value;
                overlay.querySelector('#bcHeroSummary'+i).textContent=heroChoiceLabel(option,state.values.length===2);
                close();
            }
        });
    }

    function openHeroAdvancement(unit) {
        if (!unit || !unit.model || pending(unit)===0) return;
        if (unit.inj) {toast('Risolvi prima le ferite del personaggio.');return;}
        const armyData=S;
        const old=document.getElementById('bcHeroAdvanceModal');
        if(old)old.remove();
        const overlay=document.createElement('div');
        overlay.className='mdl';
        overlay.id='bcHeroAdvanceModal';
        const data=window.BCAdvancementData;
        const state=heroRollState(unit);
        const duplicateSaved=unit.advHeroRolls?.path===unit.path&&unit.advHeroRolls?.values?.length===2&&unit.advHeroRolls.values[0]!==null&&unit.advHeroRolls.values[0]===unit.advHeroRolls.values[1];
        const validPath=Object.hasOwn(data.paths,unit.path);
        const button=(action,label,primary=false)=>'<button type="button" class="btn'+
            (primary?' pri':'')+'" data-hero-advance="'+esc(action)+'">'+esc(label)+'</button>';
        let html='<div class="mb" role="dialog" aria-modal="true" style="max-height:85vh;overflow:auto">'+
            '<section class="bc-advance-header"><h3>✦ Avanzamento eroe ✦</h3><strong class="bc-advance-name">'+esc(unit.name||unit.model)+'</strong><button type="button" class="btn bc-modal-close" data-hero-advance="cancel" aria-label="Chiudi">×</button></section>'+
            '<div class="bc-advance-ribbon">'+(validPath?'Path of '+esc(unit.path)+' · ':'')+pending(unit)+' in attesa</div>';
        const available=[],choiceMenus=[];
        const viable=validPath?Array.from({length:11},(_,i)=>i+2)
            .filter(roll=>roll!==state.used&&heroOptions(unit,roll).length):[];
        const exhausted=validPath&&!viable.length;
        const soleOutcome=validPath&&state.values.length===2&&viable.length===1;
        if(soleOutcome)state.values=[state.values.includes(viable[0])?viable[0]:null];
        if(!validPath){
            html+='<p>Seleziona il Path del tuo eroe.</p><select id="bcExistingPath"><option value="">Seleziona</option>'+
                Object.keys(data.paths).map(p=>'<option value="'+esc(p)+'">Path of '+esc(p)+'</option>').join('')+
                '</select><p>'+button('path','Conferma Path',true)+'</p>';
        }else if(exhausted){
            html+='<p>Tutti i risultati del Path sono esauriti.</p>'+button('exhausted','Concludi avanzamento',true);
        }else{
            // Path is already displayed in the ribbon.
            if(soleOutcome)html+='<p class="mu">Un solo risultato del Path è ancora applicabile: non occorre ottenere un secondo risultato impossibile.</p>';
            if(state.used)html+='<p class="mu">Il risultato '+state.used+' è già stato utilizzato in questo avanzamento e non può essere ripetuto.</p>';
            if(state.values.length===2)html+='<p class="mu">I due risultati 2D6 devono essere diversi. '+(duplicateSaved?'Il secondo risultato salvato era uguale al primo: ripetilo.':'Se escono uguali, viene ripetuto solo il secondo tiro.')+'</p>';
            state.values.forEach((roll,i)=>{
                const options=roll===null?[]:heroOptions(unit,roll);
                available[i]=options;
                html+='<section class="bc-hero-roll">'+
                    '<b>'+ (state.values.length===1?'Tiro rimanente':'Tiro '+(i+1))+'</b>';
                if(roll===null || !options.length){
                    if(roll!==null) html+='<p>Risultato '+roll+': caratteristica già al massimo o risultato non disponibile. Ripeti il tiro.</p>';
                    html+='<p><select id="bcHeroRoll'+i+'"><option value="">Risultato 2D6</option>'+
                        Array.from({length:11},(_,n)=>'<option value="'+(n+2)+'">'+(n+2)+'</option>').join('')+
                        '</select></p>';
                }else{
                    html+='<p>Risultato '+roll+'</p>';
                    if(state.values.every(v=>v!==null) &&
                       state.values.every(v=>heroOptions(unit,v).length)){
                        const choice=heroChoiceMarkup(options,i,state.values.length===2);
                        html+=choice.main+'<p>'+button('apply:'+i,'Applica risultato',true)+'</p>';
                        if(choice.menu)choiceMenus.push(choice.menu);
                    }
                }
                html+='</section>';
            });
            if(state.values.some(v=>v===null||!heroOptions(unit,v).length)) {
                html+='<p>'+button('confirm-rolls',state.values.length===1?'Conferma risultato':'Conferma risultati',true)+'</p>';
            }
        }
        html+='<section class="bc-advance-footer"></section>'+choiceMenus.join('')+'</div>';
        overlay.innerHTML=html;
        bindHeroChoiceMenus(overlay,available,state);
        overlay.addEventListener('change',e=>{
            if(e.target.matches('select[id^=bcHeroRoll]'))syncHeroRollChoices(overlay,state);
            if(e.target.matches('[data-hero-choice]')){
                e.stopPropagation();
                if(!e.target.closest('.bc-hero-choice-view'))overlay.querySelector('#bcHeroChoice'+e.target.dataset.heroChoice).value=e.target.value;
            }
        });
        overlay.addEventListener('click',function(e){
            e.stopPropagation();
            const b=e.target.closest('[data-hero-advance]');if(!b)return;
            const action=b.dataset.heroAdvance;
            if(action==='cancel'){overlay.remove();return;}
            if(S!==armyData||!S.h.includes(unit)||unit.inj||pending(unit)===0){overlay.remove();return;}
            if(action==='path'){
                const p=overlay.querySelector('#bcExistingPath').value;
                if(!Object.hasOwn(data.paths,p)){toast('Seleziona un Path.');return;}
                if(commitHeroChange(unit,()=>{
                    unit.g=Object.fromEntries(Object.entries(unit.g).map(([k,v])=>[k,v.slice()]));
                    delete unit.advHeroRolls;
                    return applyInitialPath(unit,p);
                }))openHeroAdvancement(unit);
                return;
            }
            const finish=()=>{completeOne(unit);delete unit.advHeroRolls;return true;};
            if(action==='exhausted'&&exhausted){
                if(commitHeroChange(unit,finish))overlay.remove();return;
            }
            if(action==='confirm-rolls'){
                const values=state.values.slice();
                for(let idx=0;idx<values.length;idx++){
                    const select=overlay.querySelector('#bcHeroRoll'+idx);
                    if(!select)continue;
                    const v=Number(select.value);
                    if(!Number.isInteger(v)||v<2||v>12){
                        toast('Inserisci tutti i risultati da 2 a 12.');return;
                    }
                    values[idx]=v;
                }
                if(!distinctHeroRolls(values,state.used?[state.used]:[])){toast('I due risultati devono essere diversi. Ripeti uno dei tiri.');return;}
                if(window.__tutChapter==='advancement'&&(values[0]!==6||values[1]!==9)){toast('Per questa prova scegli 6 e 9.');return;}
                if(commitHeroChange(unit,()=>{
                    unit.advHeroRolls={path:unit.path,values,...(state.used?{used:state.used}:{})};return true;
                }))openHeroAdvancement(unit);
                return;
            }
            const i=Number(action.split(':')[1]);
            if(!Number.isInteger(i)||i<0||i>=state.values.length)return;
            if(action.startsWith('apply:')){
                const raw=overlay.querySelector('#bcHeroChoice'+i).value;
                if(raw===''){toast('Scegli un avanzamento.');return;}
                const o=heroOptions(unit,state.values[i])[Number(raw)];
                if(!o){toast('caratteristica già al massimo, scegliere un altro risultato');return;}
                let detail='';
                if(o.type==='slot'&&(/\(X\)/.test(o.value))){
                    detail=window.prompt(o.value.startsWith('Combat Synergy')?'Indica il nome dell’eroe alleato':o.value.startsWith('Poisoned Attacks')?'Indica l’arma':'Indica la specie');
                    if(!detail||!detail.trim())return;
                }
                if(commitHeroChange(unit,()=>{
                    if(!applyHeroOption(unit,o,detail))return false;
                    if(o.keep&&state.values.length===2){
                        unit.advHeroRolls={path:unit.path,values:[state.values[1-i]],used:state.values[i]};
                        return true;
                    }
                    return finish();
                })){
                    if(o.keep&&state.values.length===2)openHeroAdvancement(unit);
                    else{overlay.remove();celebrateAdvancement('Avanzamento eroe!',unit,o.label);toast('Avanzamento eroe completato!');}
                }
            }
        });
        document.body.appendChild(overlay);
        if(window.BCDice)window.BCDice.attach(overlay,state.values.map((_,i)=>({selector:'#bcHeroRoll'+i,count:2})),{
            distinct:state.values.length===2||!!state.used,
            excluded:[...(state.used?[state.used]:[]),...state.values.filter((v,i)=>v!==null&&!overlay.querySelector('#bcHeroRoll'+i))]
        });
        syncHeroRollChoices(overlay,state);
    }

    /* Step 13: leadership and succession (Community Edition pp. 5, 7). */
    function commandHeroes(armyData) {
        return armyData.h.filter(u=>u.model);
    }
    function commandCounts(armyData) {
        const hs=commandHeroes(armyData);
        return {leader:hs.filter(u=>u.rank==='Leader').length,
            sergeant:hs.filter(u=>u.rank==='Sargente'||u.rank==='Sergeant').length};
    }
    function commandEligible(unit) {
        return !!(unit&&unit.model&&!ownPath(unit));
    }
    function rankAllowed(armyData,unit,rank) {
        if(!rank)return true;
        if(!commandEligible(unit))return false;
        if(rank!=='Leader'&&rank!=='Sargente')return false;
        const others=commandHeroes(armyData).filter(h=>h!==unit);
        return rank==='Leader'?!others.some(h=>h.rank==='Leader'):
            others.filter(h=>h.rank==='Sargente'||h.rank==='Sergeant').length<2;
    }
    function noteCommandLoss(armyData,unit) {
        if(!unit||!unit.model||!['Leader','Sargente','Sergeant'].includes(unit.rank))return false;
        const c=commandCounts(armyData),old=armyData.commandSuccession||{};
        armyData.commandSuccession={leader:Math.max(c.leader?1:0,old.leader||0),
            sergeant:Math.min(2,Math.max(c.sergeant,old.sergeant||0))};
        return true;
    }
    function successorTroops(armyData,ratingFn) {
        const eligible=armyData.t.filter(u=>commandEligible(u)&&!u.inj);
        if(!eligible.length)return [];
        const xp=Math.max(...eligible.map(u=>xpValue(u.xp)));
        const same=eligible.filter(u=>xpValue(u.xp)===xp);
        const best=Math.max(...same.map(u=>Number(ratingFn(u))||0));
        return same.filter(u=>(Number(ratingFn(u))||0)===best);
    }
    function successionPlan(armyData,ratingFn) {
        const target=armyData.commandSuccession;
        if(!target)return null;
        const c=commandCounts(armyData),hs=commandHeroes(armyData).filter(commandEligible);
        const free=hs.filter(u=>!u.rank&&!u.inj);
        let rank=c.leader<target.leader?'Leader':c.sergeant<target.sergeant?'Sargente':'';
        if(!rank)return {complete:true};
        let candidates=rank==='Leader'?hs.filter(u=>['Sargente','Sergeant'].includes(u.rank)&&!u.inj):free;
        if(rank==='Leader'&&!candidates.length)candidates=free;
        if(candidates.length)return {rank,kind:'h',candidates};
        const troops=successorTroops(armyData,ratingFn);
        return troops.length?{rank,kind:'t',candidates:troops}:{rank,kind:'none',candidates:[]};
    }
    function commandReady(armyData) {
        return !armyData.h.concat(armyData.t).some(u=>u.inj);
    }
    function commandActive(armyData){
        return !!(armyData.adv||(armyData.tm&&armyData.tm.run)||tmNow()>0);
    }
    function troopRating(u){return troop(u).c.rating}
    function commandPending(armyData){
        if(!armyData.commandSuccession)return false;
        const p=successionPlan(armyData,troopRating);
        return !!(p&&!p.complete&&p.kind!=='none');
    }
    function commandPathOptions(){
        return '<option value="">Scegli Path</option>'+Object.keys(D.paths).map(p=>'<option value="'+esc(p)+'">Path of '+esc(p)+'</option>').join('');
    }
    function commandModal(html,handler){
        const old=document.getElementById('bcCommandModal');if(old)old.remove();
        const o=document.createElement('div');o.id='bcCommandModal';o.className='mdl';
        o.innerHTML='<div class="mb bc-command-dialog" role="dialog" aria-modal="true">'+html+'</div>';
        o.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-command-action]');if(!b)return;
            if(b.dataset.commandAction==='close'){o.remove();return}
            handler(b.dataset.commandAction,o);
        });
        document.body.appendChild(o);return o;
    }
    function commandButton(action,label,primary=false){
        return '<button type="button" class="btn'+(primary?' pri':'')+'" data-command-action="'+action+'">'+esc(label)+'</button>';
    }
    function openSuccession(){
        const armyData=S;
        if(commandActive(armyData)){infoBox(['Successione','Completa prima la battaglia in corso.']);return}
        if(!commandReady(armyData)){infoBox(['Successione','Risolvi prima tutte le ferite dei caduti.']);return}
        const plan=successionPlan(armyData,troopRating);
        if(!plan)return;
        if(plan.complete){delete armyData.commandSuccession;save();render();infoBox(['Gerarchia completata','La compagnia ha ripristinato i gradi vacanti.']);return}
        const rank=plan.rank;
        if(plan.kind==='none'){infoBox(['Successione','Nessun sostituto idoneo al momento. La vacanza rimane registrata.']);return}
        const choices=plan.candidates.map((u,i)=>'<option value="'+i+'">'+esc((plan.kind==='t'?'Truppa ':'Eroe ')+(armyData[plan.kind].indexOf(u)+1)+' · '+(u.name||u.model))+' · '+xpValue(u.xp)+' XP'+(plan.kind==='t'?' · '+troopRating(u)+' pt':'')+'</option>').join('');
        commandModal('<h3>Successione · '+rank+'</h3><p>'+(plan.kind==='t'?'Nessun eroe disponibile: promozione della truppa con più XP e, a parità, rating più alto.':'Scegli il nuovo '+rank+' tra gli eroi idonei.')+'</p>'+
            '<label>Personaggio</label><select id="bcCommandCandidate"><option value="">Scegli personaggio</option>'+choices+'</select>'+
            (plan.kind==='t'?'<label>Heroic Path</label><select id="bcCommandPath">'+commandPathOptions()+'</select>':'')+
            '<section class="bc-advance-footer">'+commandButton('close','Più tardi')+commandButton('confirm','Conferma successione',true)+'</section>',(action,o)=>{
            if(action!=='confirm'||S!==armyData||commandActive(armyData)||!commandReady(armyData))return;
            const v=o.querySelector('#bcCommandCandidate').value;
            if(v===''){toast('Scegli il personaggio.');return}
            const unit=plan.candidates[Number(v)],next=successionPlan(armyData,troopRating);
            if(!next||next.rank!==rank||next.kind!==plan.kind||!next.candidates.includes(unit)){o.remove();openSuccession();return}
            if(plan.kind==='t'){
                const path=o.querySelector('#bcCommandPath').value;
                if(!path){toast('Scegli il Path.');return}
                if(!promoteToHero(unit,path,false,rank))return;
            }else{
                if(!rankAllowed(armyData,unit,rank))return;
                const prev=unit.rank;unit.rank=rank;
                if(!save()){unit.rank=prev;toast('Successione non salvata.');return}
            }
            o.remove();render();
            // The promotion celebration remains visible before the next succession.
            const p=successionPlan(armyData,troopRating);
            if(p&&p.complete){delete armyData.commandSuccession;save();render();toast('Gerarchia completata!')}
            else toast('Successione registrata. Completa eventuali altri gradi dalla Panoramica.');
        });
    }
    function initialCandidates(armyData){
        return armyData.t.filter(u=>commandEligible(u)&&!u.inj);
    }
    function canFoundCommand(armyData){
        return !!armyData.bc&&!armyData.commandSuccession&&!armyData.h.some(u=>!emp(u))&&
            commandReady(armyData)&&initialCandidates(armyData).length>=3;
    }
    function foundCommand(armyData,units,paths){
        if(!canFoundCommand(armyData)||units.length!==3||paths.length!==3||
            new Set(units).size!==3||!units.every(u=>initialCandidates(armyData).includes(u)))return false;
        const promoted=units.map((u,i)=>buildPromotedHero(u,paths[i],false,i===0?'Leader':'Sargente'));
        if(promoted.some(u=>!u))return false;
        const oldH=armyData.h,oldT=armyData.t,oldDirty=armyData.tDirty;
        armyData.h=oldH.filter(u=>!emp(u)).concat(promoted);
        armyData.t=oldT.filter(u=>!units.includes(u));armyData.tDirty=true;
        if(!save()){armyData.h=oldH;armyData.t=oldT;armyData.tDirty=oldDirty;return false}
        Object.keys(OP).forEach(k=>{if(k.startsWith('h.')||k.startsWith('t.'))delete OP[k]});
        return true;
    }
    // Each slot retains its own choice; candidates assigned elsewhere are omitted.
    function founderChoices(values,count,slot){
        const reserved=new Set(values.filter((v,i)=>i!==slot&&v!==''));
        return Array.from({length:count},(_,i)=>String(i)).filter(v=>!reserved.has(v)||v===values[slot]);
    }
    function syncFounderChoices(selects,catalogue){
        const values=selects.map(el=>el.value);
        selects.forEach((el,slot)=>{
            const allowed=new Set(founderChoices(values,catalogue.length-1,slot));
            el.replaceChildren(...catalogue.filter(o=>o.value===''||allowed.has(o.value)).map(o=>o.cloneNode(true)));
            el.value=values[slot];
        });
    }
    function openFoundCommand(){
        const armyData=S;
        if(!canFoundCommand(armyData))return;
        if(commandActive(armyData)){infoBox(['Fondazione','Completa prima la battaglia in corso.']);return}
        const candidates=initialCandidates(armyData);
        const options='<option value="">Scegli personaggio</option>'+candidates.map((u,i)=>'<option value="'+i+'">'+esc('Truppa '+(armyData.t.indexOf(u)+1)+' · '+(u.name||u.model))+'</option>').join('');
        const modal=commandModal('<h3>Fondazione della compagnia</h3><p>Scegli tre membri diversi della compagnia: un Leader e due Sergenti. Ognuno riceve 1 Might, 1 Will, 1 Fate e il proprio Path.</p>'+
            ['Leader','Sargente 1','Sargente 2'].map((rank,i)=>'<section class="bc-command-slot"><b>'+rank+'</b><select id="bcFounder'+i+'">'+options+'</select><select id="bcFounderPath'+i+'">'+commandPathOptions()+'</select></section>').join('')+
            '<section class="bc-advance-footer">'+commandButton('close','Annulla')+commandButton('confirm','Conferma fondazione',true)+'</section>',(action,o)=>{
            if(action!=='confirm'||S!==armyData||commandActive(armyData)||!canFoundCommand(armyData))return;
            const indexes=[0,1,2].map(i=>o.querySelector('#bcFounder'+i).value);
            const paths=[0,1,2].map(i=>o.querySelector('#bcFounderPath'+i).value);
            if(indexes.some(v=>v==='')||paths.some(v=>!v)||new Set(indexes).size!==3){toast('Scegli tre personaggi diversi e tutti i Path.');return}
            if(!foundCommand(armyData,indexes.map(v=>candidates[Number(v)]),paths)){toast('Fondazione non salvata.');return}
            o.remove();tab='h';render();scrollTo(0,0);if(window.__tutChapter!=='company')infoBox(['Compagnia fondata!','Leader e due Sergenti pronti per la battaglia.']);
        });
        const selects=[0,1,2].map(i=>modal.querySelector('#bcFounder'+i));
        const catalogue=Array.from(selects[0].options).map(o=>o.cloneNode(true));
        selects.forEach(el=>el.addEventListener('change',()=>syncFounderChoices(selects,catalogue)));
        syncFounderChoices(selects,catalogue);
    }
    function commandHTML(armyData,tile=false){
        
        const c=commandCounts(armyData),pending=armyData.commandSuccession;
        if(!armyData.bc&&!pending)return '';
        const hs=commandHeroes(armyData),leader=hs.find(u=>u.rank==='Leader'),sergeants=hs.filter(u=>['Sargente','Sergeant'].includes(u.rank));
        const name=u=>esc(u?(u.name||u.model):'Da nominare');
        const ranks='<div class="bc-rank-names">'+[['Leader',leader],['Sergente',sergeants[0]],['Sergente',sergeants[1]]].map(([label,u])=>'<div><span>'+label+':</span> <b>'+name(u)+'</b></div>').join('')+'</div>';
        return (tile?'<section class="tile te bc-summary-tile"><small>Gerarchia della compagnia</small>'+ranks+'':'<section class="card bc-command-card"><h3>Gerarchia della compagnia</h3><p>Leader: '+c.leader+'/1 · Sergenti: '+c.sergeant+'/2</p>')+
            (c.leader>1||c.sergeant>2?'<p class="bc-command-warning">Gradi in eccesso: correggi le schede degli eroi.</p>':'')+
            (pending?'<p class="bc-command-warning">Successione da completare.</p><button class="btn pri" data-command-open="succession">Gestisci successione</button>':
            armyData.customCompanyDraft!==true&&canFoundCommand(armyData)?'<button class="btn pri" data-command-open="found">Scegli Leader e Sergenti iniziali</button>':'')+'</section>';
    }
    document.addEventListener('click',e=>{
        const b=e.target.closest&&e.target.closest('[data-command-open]');
        if(!b)return;e.stopImmediatePropagation();e.preventDefault();
        if(b.dataset.commandOpen==='found')openFoundCommand();else openSuccession();
    },true);

    window.BCAdvancement = Object.freeze({
        XP_STEP,
        rankAllowed,
        founderChoices,
        syncFounderChoices,
        noteCommandLoss,
        commandPending,
        openSuccession,
        commandHTML,
        ownPath,
        pending,
        setPending,
        updateXP,
        setInitialXP,
        confirmInitialCompany,
        addXP,
        addBonus,
        completeOne,
        hasPending,
        totalPending,
        applyInitialPath,
        promoteToHero,
        openHeroPromotion,
        getTroopPromotions,
        openTroopAdvancement,
        heroStatPlan,
        applyHeroStat,
        heroOptions,
        applyHeroOption,
        heroRollState,
        distinctHeroRolls,
        heroStatName,
        syncHeroRollChoices,
        openHeroAdvancement,
        showLevelUpNotice,
        showPendingAdvancementsNotice
    });

})();


/* Step 14 — recruitment. Persist paid rolls before displaying their result. */
(function(){
'use strict';
function config(a){return window.BCRecruitmentData&&window.BCRecruitmentData.tables[a.bc]}
function count(a){return a.h.concat(a.t).filter(u=>u.model).reduce((n,u)=>n+(u.model==='Warg Marauder'?3:1),a.wand?1:0)}
function balance(a){return Math.max(0,Math.floor(+a.infl||0))}
function active(a){return !!(a.adv||(a.tm&&a.tm.run)||tmNow()>0)}
function available(a){return a.customCompanyDraft!==true&&!active(a)&&!a.h.concat(a.t,a.wand&&a.ex?.w?[a.ex.w]:[]).some(u=>u.inj||u.injTreatment)&&!BCAdvancement.hasPending(a)&&!BCAdvancement.commandPending(a)}
function match(model,key){return model===key||model.startsWith(key+' with ')||model.startsWith(key+' ')}
function rareMatch(model,key){return match(model,key)||(key==='Hobbit'&&/^(Tookish Hunter|Battlin’ Brandybuck)$/.test(model))}
function maxSlots(a){return window.BCRecruitmentData.limits[a.bc]||15}
const vaultModels=['Iron Shield Bearer','Foe Spear Wielder'];
function vaultCounts(a){const all=a.h.concat(a.t);return vaultModels.map(m=>all.filter(u=>u.model===m).length)}
function legal(a,models){
 if(count(a)+models.reduce((n,m)=>n+(m==='Warg Marauder'?3:1),0)>maxSlots(a))return 'Limite della compagnia raggiunto.';
 const all=a.h.concat(a.t).map(u=>u.model).filter(Boolean).concat(models);
 if(a.bc==='Durins_Folk'&&vaultModels.some(m=>all.filter(v=>v===m).length>2))return 'Vault Warden Team: Rare 2.';
 const rare=window.BCRecruitmentData.rare[a.bc]||{};
 for(const k of Object.keys(rare))if(all.filter(m=>rareMatch(m,k)).length>rare[k])return 'Limite Rare '+rare[k]+' · '+k;
 if(a.bc==='Defenders_of_the_North'&&all.filter(m=>/^Iron Hills Dwarf/.test(m)).length>all.filter(m=>/^(Warrior of Dale|Knight of Dale)/.test(m)).length)return 'I Nani non possono superare i modelli di Dale.';
 return '';
}
function resolve(a,expr){
 let n=1;const m=expr.match(/^([2-9])\*(.*)$/);if(m){n=+m[1];expr=m[2]}
 const b=D.bcs.find(x=>x.id===a.bc);let choices=[];
 for(const k of expr.split('|')){
  if(k.startsWith('@'))choices.push(...(b.models||[]).filter(v=>match(v,k.slice(1))));
  else choices.push(k);
 }
 if(a.bc==='Wanderers_in_the_Wild')choices=choices.filter(v=>!(/^(Hobbit|Tookish Hunter|Battlin’ Brandybuck)/.test(v))||!a.h.concat(a.t).some(u=>u.model===v));
 if(a.bc==='Shire'&&n===1&&!a.h.concat(a.t).some(u=>u.model==='Ranger of the North'))choices.push('Ranger of the North');
 if(a.bc==='Fornost')choices.push('Hobbit Archer');
 return {n,choices:[...new Set(choices)].map(v=>{const mounted=a.bc==='Rohan'&&v==='Rohan Royal Guard on horse';const model=mounted?'Rohan Royal Guard':v;return {model,label:v,extra:mounted?['Horse']:[],known:!!D.profiles[model]&&(b.models||[]).includes(model)}})};
}
function chart(a,phase,roll){let t=config(a);return phase==='special'?t[5+roll]:roll===1?'':t[roll-1]}
function state(a){return a.recruitment&&a.recruitment.bc===a.bc?a.recruitment:null}
function persist(a,mutate){const old={infl:a.infl,recruitment:a.recruitment,recruitLocked:a.recruitLocked,t:a.t,h:a.h,tDirty:a.tDirty,scenarioRewards:a.scenarioRewards,campaignEvents:a.campaignEvents};if(!mutate())return false;const added=a.h.concat(a.t).filter(u=>u.model&&!old.h.includes(u)&&!old.t.includes(u));if(added.length&&window.BCHistory)BCHistory.record(a,'recruit',added);if(!save()){Object.assign(a,old);toast('Reclutamento non salvato.');return false}return true}
function close(){document.getElementById('bcRecruitModal')?.remove()}
function modal(html,handler){close();let o=document.createElement('div');o.id='bcRecruitModal';o.className='mdl';o.innerHTML='<div class="mb bc-command-dialog" role="dialog" aria-modal="true">'+html+'</div>';o.addEventListener('click',e=>{e.stopPropagation();let b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='close'){close();return}handler(b.dataset.a,o)});document.body.appendChild(o);return o}
function btn(a,label,primary=false){return '<button type="button" class="btn'+(primary?' pri':'')+'" data-a="'+a+'">'+esc(label)+'</button>'}
function header(a,title){return '<h3>'+esc(title)+'</h3><div class="bc-rec-stats"><div><small>Influenza disponibile</small><b>'+balance(a)+'</b></div><div><small>Posti occupati</small><b>'+count(a)+' / '+maxSlots(a)+'</b></div></div>'}
function outcome(a,phase,n){
 if(phase==='main'&&n===1)return 'Nessun rinforzo';
 const expr=chart(a,phase,n);
 if(expr==='!')return 'Tira sulla Special Chart';
 if(!expr)return 'Non disponibile';
 return expr.replace(/^(\d+)\*/,'$1 × ').replaceAll('@','').replaceAll('|',' / ');
}
function costFor(a,p,n){return p.phase==='main'&&n===1&&a.bc!=='Helms_Deep'?0:p.base+n-p.roll}
function resultTable(a,phase,p=null,selected=null,paid=false){
 const max=p&&!paid?Math.min(3,6-p.roll,Math.max(0,balance(a)-p.base)):0;
 return '<div class="bc-rec-table-wrap"><table class="bc-rec-table"><caption>'+(phase==='special'?'Special Chart · D6':'Reinforcement Chart · D6')+'</caption><thead><tr><th scope="col">D6</th><th scope="col">Esito</th>'+(p&&!paid?'<th scope="col">Extra</th>':'')+'</tr></thead><tbody>'+Array.from({length:6},(_,i)=>{
 const n=i+1,reachable=p&&!paid&&n>=p.roll&&n<=p.roll+max,current=selected===n,original=p&&!paid&&n===p.roll;
 const cls=(current?'is-current':p&&!paid?(reachable?'is-reachable':'is-unreachable'):'')+(original?' is-original':'');
 const label=esc(outcome(a,phase,n));
 const detail=(original?'<small class="bc-rec-original">Tiro originale</small>':'')+(current?'<small class="bc-rec-marker">Selezionato</small>':'');
 const action=reachable?'<button type="button" class="bc-rec-row-button" data-a="result-'+n+'" aria-pressed="'+(current?'true':'false')+'">'+label+detail+'</button>':label+detail;
 return '<tr class="'+cls.trim()+'" data-recruit-row="'+n+'"><th scope="row">'+n+'</th><td>'+action+'</td>'+(p&&!paid?'<td class="bc-rec-extra">'+(reachable?'+'+(n-p.roll):'—')+'</td>':'')+'</tr>';
 }).join('')+'</tbody></table></div>';
}
function resultOptions(a,phase,n,picks=[]){
 if(phase==='main'&&n===1)return '<p class="bc-rec-note">Nessun modello verrà reclutato.</p>';
 const expr=chart(a,phase,n);
 if(expr==='!')return '<p class="bc-rec-note">Conferma per tirare sulla tabella speciale.</p>';
 if(!expr)return '<p class="bc-rec-note">Nessuna opzione registrata.</p>';
 if(a.bc==='Durins_Folk'&&phase==='special'){
  const options=vaultOptions(a,expr);
  return options.length?'<ul class="bc-rec-option-list">'+options.map((ms,i)=>'<li><button type="button" class="bc-rec-choice'+((options.length===1||picks[0]===i)?' is-picked':'')+'" data-a="vault-'+i+'" aria-pressed="'+(options.length===1||picks[0]===i)+'">'+esc(ms.join(' + '))+'</button></li>').join('')+'</ul>':'<p class="bc-rec-note">Nessun rinforzo consentito. Conferma per la gestione manuale.</p>';
 }
 const result=resolve(a,expr);
 return (result.n>1?'<p class="bc-rec-note">Reclute da scegliere: '+result.n+'</p>':'')+Array.from({length:result.n},(_,i)=>'<div class="bc-rec-inline-pick">'+(result.n>1?'<b>Rinforzo '+(i+1)+'</b>':'')+'<ul class="bc-rec-option-list">'+result.choices.map((v,j)=>'<li><button type="button" class="bc-rec-choice'+(picks[i]===j?' is-picked':'')+'" data-a="pick-'+i+'-'+j+'" aria-pressed="'+(picks[i]===j)+'"'+(!v.known?' disabled':'')+'>'+esc(v.label||v.model)+(!v.known?' · Profilo non disponibile':'')+'</button></li>').join('')+'</ul>'+(a.bc==='Wanderers_in_the_Wild'?'<label>Path <select id="bcInlinePath'+i+'"><option value="">Scegli Path</option>'+Object.keys(D.paths).map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></label>':'')+'</div>').join('')+(result.choices.length?'':'<p class="bc-rec-note">Nessuna opzione disponibile.</p>')+'<p class="bc-rec-note">I limiti della compagnia vengono verificati alla conferma.</p>';
}
function resultSummary(a,p,n,picks=[]){const extra=n-p.roll;return '<section class="bc-rec-result"><div class="bc-rec-detail-head"><small>Esito selezionato · D6 '+n+'</small><strong>'+esc(outcome(a,p.phase,n))+'</strong></div><div class="bc-rec-spend'+(extra?' has-extra':'')+'"><b>+'+extra+' influenza</b><small>'+ (extra?'Punti aggiuntivi per modificare il tiro':'Nessun incremento del tiro')+'</small></div><div class="bc-rec-cost"><span>Spesa totale <b>'+costFor(a,p,n)+'</b></span><span>Residuo <b>'+(balance(a)-costFor(a,p,n))+'</b></span></div><h4>Opzioni di reclutamento</h4>'+resultOptions(a,p.phase,n,picks)+'</section>'}
function rollDialog(a,phase){
 let cost=phase==='main'?config(a)[0]:0;
 let rendezvous=phase==='main'&&a.scenarioRewards?.bc===a.bc&&a.scenarioRewards.rendezvous;
 let o=modal(header(a,phase==='main'?'Recluta rinforzi':'Special Chart')+'<p>Costo base: '+cost+' influenza. Inserisci il risultato D6.</p>'+resultTable(a,phase)+'<input id="bcRecruitRoll" type="number" min="1" max="6" step="1" inputmode="numeric">'+(rendezvous?'<label>Rendezvous · modifica gratuita<select id="bcRendezvous"><option value="0">0</option><option value="-1">−1</option><option value="1">+1</option></select></label>':'')+'<section class="bc-advance-footer">'+btn('close','Annulla')+btn('ok','Conferma tiro',true)+'</section>',(action,o)=>{
 if(action!=='ok'||S!==a||!available(a))return;
 let r=Number(o.querySelector('#bcRecruitRoll').value);if(!Number.isInteger(r)||r<1||r>6){toast('Inserisci un risultato da 1 a 6.');return}
 if(window.__tutChapter==='recruitment'&&r!==(phase==='main'?4:3)){toast('Per questa prova inserisci '+(phase==='main'?4:3));return}
 if(phase==='main'&&(state(a)||a.recruitLocked||balance(a)<cost))return;
 if(phase==='special'&&state(a)?.phase!=='special-wait')return;
 let original=r,mod=rendezvous?Number(o.querySelector('#bcRendezvous')?.value||0):0;
 if(![-1,0,1].includes(mod)||r+mod<1||r+mod>6)return toast('Risultato modificato non valido.');
 r+=mod;
 const consume=()=>{if(rendezvous){a.scenarioRewards={...a.scenarioRewards};delete a.scenarioRewards.rendezvous}};
 if(phase==='main'&&r===6&&chart(a,phase,r)==='!'){
  if(!persist(a,()=>{consume();a.infl=balance(a)-cost;a.recruitment={bc:a.bc,phase:'special-wait',source:phase,final:r};return true}))return;
  render();rollDialog(a,'special');return;
 }
 if(!persist(a,()=>{consume();a.recruitment={bc:a.bc,phase,roll:r,original,modifier:mod,base:cost,boost:0};return true}))return;
 showResult(a)
 });if(window.BCDice)BCDice.attach(o,[{selector:'#bcRecruitRoll',count:1}])
}
function showResult(a){
 let p=state(a);if(!p)return open();if(p.phase==='special-wait')return rollDialog(a,'special');
 let max=Math.min(3,6-p.roll,Math.max(0,balance(a)-p.base));
 let selected=p.roll,picks=[];
 const preview=()=>resultTable(a,p.phase,p,selected)+resultSummary(a,p,selected,picks);
 const repaint=o=>{const paths=Array.from(o.querySelectorAll('[id^="bcInlinePath"]'),e=>e.value);o.querySelector('#bcRecruitPreview').innerHTML=preview();paths.forEach((v,i)=>{const el=o.querySelector('#bcInlinePath'+i);if(el)el.value=v})};
 let html=header(a,p.phase==='special'?'Risultato Special Chart':'Risultato reclutamento')+'<p>Tiro originale: <b>'+(p.original??p.roll)+'</b>'+(p.modifier?' · Rendezvous '+(p.modifier>0?'+':'')+p.modifier+' → '+p.roll:'')+' · Costo base: '+p.base+' influenza.</p><div id="bcRecruitPreview">'+preview()+'</div><section class="bc-advance-footer">'+btn('close','Più tardi')+btn('ok','Conferma risultato',true)+'</section>';
 modal(html,(action,o)=>{
 if(S!==a||state(a)!==p||!available(a))return;
 if(action.startsWith('result-')){
  const n=Number(action.slice(7));
  if(!Number.isInteger(n)||n<p.roll||n>p.roll+max||balance(a)<costFor(a,p,n))return;
  if(selected!==n)picks=[];
  selected=n;
  repaint(o);
  o.querySelector('[data-a="result-'+n+'"]')?.focus({preventScroll:true});
  return;
 }
 if(action.startsWith('vault-')){
  if(a.bc!=='Durins_Folk'||p.phase!=='special')return;
  const i=Number(action.slice(6)),options=vaultOptions(a,chart(a,p.phase,selected));
  if(!options[i])return;picks[0]=i;repaint(o);return;
 }
 if(action.startsWith('pick-')){
  const [,i,j]=action.split('-').map(Number),expr=chart(a,p.phase,selected);
  if(!expr||expr==='!')return;
  const r=resolve(a,expr);if(i<0||i>=r.n||!r.choices[j]?.known)return;
  picks[i]=j;repaint(o);o.querySelector('[data-a="'+action+'"]')?.focus({preventScroll:true});return;
 }
 if(action!=='ok')return;
 let boost=selected-p.roll;if(!Number.isInteger(boost)||boost<0||boost>max||balance(a)<costFor(a,p,selected))return;
 let final=selected;
 if(p.phase==='main'&&final===1){if(!persist(a,()=>{a.recruitment=null;a.recruitLocked=a.bc!=='Helms_Deep';if(a.bc==='Helms_Deep')a.infl=balance(a)-p.base;return true}))return;close();render();infoBox(['Nessun rinforzo',a.bc==='Helms_Deep'?'Nessun rinforzo. Costo: '+p.base+' influenza.':'Nessuna influenza spesa. Nuovi tiri dalla prossima fase post-battaglia.']);return}
 const expr=chart(a,p.phase,final);
 if(expr&&a.bc==='Durins_Folk'&&p.phase==='special'){
  const options=vaultOptions(a,expr);
  if(options.length){
   const ms=options.length===1?options[0]:options[picks[0]];
   if(!ms)return toast('Seleziona il rinforzo.');
   vaultComplete(a,ms,p.base+boost);return;
  }
 }
 if(expr&&expr!=='!'&&!(a.bc==='Durins_Folk'&&p.phase==='special')){
  const r=resolve(a,expr),models=Array.from({length:r.n},(_,i)=>r.choices[picks[i]]);
  const possible=r.choices.some(v=>v.known&&!legal(a,[v.model])&&!compositionError(a,[recruitUnit(v)]));
  if(!possible){/* Preserve paid-result recovery and manual fallback. */}
  else{
   if(models.some(v=>!v||!v.known))return toast('Seleziona tutti i rinforzi.');
   const error=legal(a,models.map(v=>v.model));if(error)return toast(error);
   const units=models.map(recruitUnit),violation=compositionError(a,units);if(violation)return toast('Limite superato: '+violation);
   let heroes=[];
   if(a.bc==='Wanderers_in_the_Wild')for(let i=0;i<units.length;i++){const path=o.querySelector('#bcInlinePath'+i)?.value;if(!D.paths[path])return toast('Scegli tutti i Path.');let h=Object.assign(newH(),units[i]);h.g=Object.assign(mk(HS),units[i].g);h.mfw=[1,1,1];BCAdvancement.applyInitialPath(h,path);heroes.push(h)}
   if(!persist(a,()=>{a.infl=balance(a)-p.base-boost;a.t=heroes.length?a.t:a.t.concat(units);a.h=a.h.concat(heroes);a.tDirty=true;a.recruitment=null;return true}))return;
   close();render();infoBox(['Rinforzi reclutati!',...models.map(v=>v.model)]);return;
  }
 }
 if(!persist(a,()=>{a.infl=balance(a)-p.base-boost;a.recruitment={bc:a.bc,phase:chart(a,p.phase,final)==='!'?'special-wait':'choose',source:p.phase,final};return true}))return;
 render();resume(a)
 });
}
function resume(a){let p=state(a);if(!p)return open();if(p.phase==='choose')return choose(a);return showResult(a)}
function recruitUnit(v){const u=newT();u.model=v.model;u.g.bw=[...new Set([...(D.bwbase[v.model]||[]),...(v.extra||[])])];while(u.g.bw.length<6)u.g.bw.push('');u.bwa=1;return u}
function compositionError(a,units){return window.BCLegality?window.BCLegality.addition(a,units).map(v=>v.label+' '+v.n+'/'+v.max).join(', '):''}
function choose(a){
 let p=state(a);if(!p||p.phase!=='choose')return;
 let expr=p.source==='direct'?window.BCRecruitmentData.special[a.bc][0]:chart(a,p.source,p.final);if(!expr)return;
 if(a.bc==='Durins_Folk'&&p.source==='special')return vaultChoice(a,p,expr);
 let result=resolve(a,expr);
 let slots=result.n;
 const direct=p.source==='direct';
 let options='<option value="">Scegli profilo</option>'+result.choices.map((v,i)=>'<option value="'+i+'"'+(!v.known?' disabled':'')+'>'+esc((v.label||v.model)+(!v.known?' — profilo non disponibile':''))+'</option>').join('');
 let html=header(a,'Aggiungi rinforzi')+'<div class="bc-rec-result"><small>Risultato confermato · D6 '+p.final+'</small><strong>'+esc(direct?expr:outcome(a,p.source,p.final))+'</strong></div>'+(direct?'':resultTable(a,p.source,null,p.final,true))+'<div class="bc-rec-picks">'+Array.from({length:slots},(_,i)=>'<label>Rinforzo '+(i+1)+'</label><select id="bcRecruitPick'+i+'">'+options+'</select>'+(a.bc==='Wanderers_in_the_Wild'?'<label>Path</label><select id="bcRecruitPath'+i+'"><option value="">Scegli Path</option>'+Object.keys(D.paths).map(k=>'<option>'+esc(k)+'</option>').join('')+'</select>':'')).join('')+'</div><p class="bc-rec-note">I limiti della compagnia vengono verificati alla conferma.</p><section class="bc-advance-footer">'+btn('close','Più tardi')+btn('ok','Aggiungi',true)+'</section><div class="bc-rec-secondary">';
 if(!direct&&p.final>(p.source==='main'?2:1))html+=btn('lower','Valuta risultato inferiore (solo se non consentito)');
 html+=btn('manual','Gestione manuale del risultato')+'</div>';
 modal(html,(action,o)=>{
 if(S!==a||state(a)!==p||!available(a))return;
 if(action==='lower'&&!direct){if(result.n===1&&result.choices.some(v=>v.known&&!legal(a,[v.model])&&!compositionError(a,[recruitUnit(v)]))){toast('Il risultato contiene un rinforzo disponibile.');return}let next=p.final-1;if(next<(p.source==='main'?2:1))return;if(!persist(a,()=>{a.recruitment={...p,final:next};return true}))return;choose(a);return}
 if(action==='manual'){close();confirmBox('Chiudere il reclutamento già pagato e gestire manualmente i rinforzi?',()=>{if(S!==a||state(a)!==p)return;if(persist(a,()=>{a.recruitment=null;return true})){close();render()}});return}
 if(action!=='ok')return;
 let picks=Array.from({length:slots},(_,i)=>o.querySelector('#bcRecruitPick'+i).value);
 if(picks.some(v=>v==='')){toast('Seleziona tutti i rinforzi.');return}
 let models=picks.map(v=>result.choices[+v]);if(models.some(v=>!v||!v.known))return;
 let error=legal(a,models.map(v=>v.model));if(error){toast(error);return}
 let units=models.map(recruitUnit);const violation=compositionError(a,units);if(violation){toast('Limite superato: '+violation);return}
 let heroes=[];
 if(a.bc==='Wanderers_in_the_Wild'){
 for(let i=0;i<units.length;i++){let path=o.querySelector('#bcRecruitPath'+i).value;if(!D.paths[path]){toast('Scegli tutti i Path.');return}let h=Object.assign(newH(),units[i]);h.g=Object.assign(mk(HS),units[i].g);h.mfw=[1,1,1];BCAdvancement.applyInitialPath(h,path);heroes.push(h)}
 }
 if(!persist(a,()=>{a.t=heroes.length?a.t:a.t.concat(units);a.h=a.h.concat(heroes);a.tDirty=true;a.recruitment=null;return true}))return;
 close();render();infoBox(['Rinforzi reclutati!',...models.map(v=>v.model)])
 })
}
function vaultOptions(a,expr){
 const counts=vaultCounts(a),pair=expr==='Vault Warden Team',b=D.bcs.find(x=>x.id===a.bc);
 let options=pair?[vaultModels]:resolve(a,expr).choices.filter(v=>v.known).map(v=>[v.model]);
 if(pair&&count(a)+2>maxSlots(a))options=[['Khazâd Guard'],['Iron Guard']];
 if(pair&&legal(a,vaultModels)&&count(a)+2<=maxSlots(a))options=[['Iron Guard'],['Khazâd Guard']];
 if(counts[0]!==counts[1])options.push([vaultModels[counts[0]<counts[1]?0:1]]);
 options=options.filter(ms=>ms.every(m=>D.profiles[m]&&b.models.includes(m))&&!legal(a,ms)&&!compositionError(a,ms.map(model=>recruitUnit({model}))));
 return options;
}
function vaultUnits(a,ms){
 const existing=a.h.concat(a.t),missing=ms.length===1&&vaultModels.includes(ms[0]);
 const partner=missing?existing.find(u=>u.model===vaultModels.find(m=>m!==ms[0])&&u.vaultTeam&&!existing.some(v=>v.model===ms[0]&&v.vaultTeam===u.vaultTeam)):null;
 const id=ms.length===2?('vault-'+Date.now()+'-'+Math.random().toString(36).slice(2,9)):partner?.vaultTeam;
 const units=ms.map(model=>{const u=newT();u.model=model;u.g.bw=(D.bwbase[model]||[]).slice();while(u.g.bw.length<6)u.g.bw.push('');u.bwa=1;if(id)u.vaultTeam=id;return u});
 return units;
}
function vaultComplete(a,ms,cost=0){
 if(!ms||balance(a)<cost||legal(a,ms))return false;
 const units=vaultUnits(a,ms);if(compositionError(a,units))return false;
 if(!persist(a,()=>{a.infl=balance(a)-cost;a.t=a.t.concat(units);a.tDirty=true;a.recruitment=null;return true}))return false;
 close();render();infoBox(['Rinforzi reclutati!',...ms]);return true;
}
function vaultChoice(a,p,expr){
 const counts=vaultCounts(a),options=vaultOptions(a,expr);
 if(options.length===1){vaultComplete(a,options[0]);return}
 let h=header(a,'Special Chart · Durin’s Folk')+'<div class="bc-rec-result"><small>Risultato confermato · D6 '+p.final+'</small><strong>'+esc(expr)+'</strong></div>'+resultTable(a,'special',null,p.final,true)+'<p class="bc-rec-note">Vault Warden Team: 2 modelli, 25 punti. Iron Shield Bearer '+counts[0]+'/2 · Foe Spear Wielder '+counts[1]+'/2.</p>'+options.map((ms,i)=>btn('pick'+i,ms.join(' + '),true)).join('')+btn('close','Più tardi')+btn('manual','Gestione manuale');
 modal(h,(action)=>{if(S!==a||state(a)!==p||!available(a))return;
 if(action==='manual'){close();confirmBox('Chiudere il risultato già pagato?',()=>{if(S===a&&state(a)===p&&persist(a,()=>{a.recruitment=null;return true}))render()});return}
 const ms=options[Number(action.slice(4))];if(!action.startsWith('pick')||!ms||legal(a,ms))return;
 vaultComplete(a,ms);
 })
}

function open(){
 let a=S,t=config(a);if(!t)return infoBox(['Reclutamento','Tabella non disponibile per questa compagnia.']);
 if(!available(a))return infoBox(['Reclutamento','Completa battaglia, ferite, avanzamenti e successione prima di reclutare.']);
 if(state(a))return resume(a);
 if(a.recruitLocked)return infoBox(['Reclutamento','Nessun altro tiro fino alla prossima battaglia.']);
 if(count(a)>=maxSlots(a))return infoBox(['Reclutamento','Limite della compagnia raggiunto.']);
 if(balance(a)<t[0])return infoBox(['Reclutamento','Influenza insufficiente: servono '+t[0]+' punti.']);
 rollDialog(a,'main')
}
function direct(){
 let a=S,d=window.BCRecruitmentData.special[a.bc];
 if(!d||!available(a)||state(a))return infoBox(['Unità speciale','Completa prima le operazioni pendenti.']);
 let model=d[0],cost=d[1],error=legal(a,[model]);
 if(error||balance(a)<cost)return infoBox(['Unità speciale',error||'Influenza insufficiente: servono '+cost+' punti.']);
 let b=D.bcs.find(x=>x.id===a.bc);
 const options=b.models.filter(v=>match(v,model)&&D.profiles[v]);
 if(!options.length)return infoBox(['Unità speciale',model+' · '+cost+' influenza. Profilo non ancora verificato nel database. Nessun punto speso.']);
 modal(header(a,'Acquista '+model)+'<p>Costo: '+cost+' influenza</p><label>Profilo ed equipaggiamento</label><select id="bcDirectProfile">'+options.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select><section class="bc-advance-footer">'+btn('close','Annulla')+btn('ok','Conferma acquisto',true)+'</section>',(action,o)=>{
 if(action!=='ok'||S!==a||!available(a)||state(a)||balance(a)<cost)return;
 let picked=o.querySelector('#bcDirectProfile').value;
 if(!options.includes(picked)||legal(a,[picked]))return toast('Profilo non disponibile o limite raggiunto.');
 let u=newT();u.model=picked;u.g.bw=(D.bwbase[picked]||[]).slice();while(u.g.bw.length<6)u.g.bw.push('');u.bwa=1;
 const violation=compositionError(a,[u]);if(violation)return toast('Limite superato: '+violation);
 if(persist(a,()=>{a.infl=balance(a)-cost;a.t=a.t.concat(u);a.tDirty=true;return true})){close();render();infoBox(['Unità speciale reclutata',picked])}
 })
}
function html(a,tile=false){if(a.customCompanyDraft===true)return '';if((window.__tutOpen&&window.__tutChapter!=='recruitment')||!config(a))return '';let d=window.BCRecruitmentData.special[a.bc];return (tile?'<section class="tile ts bc-summary-tile"><small>Reclutamento</small><div class="n">'+count(a)+'/'+maxSlots(a)+'</div><em>'+config(a)[0]+' influenza · Posti occupati</em>':'<section class="card bc-command-card"><h3>Reclutamento</h3><p>Costo: '+config(a)[0]+' influenza · Posti: '+count(a)+'/'+maxSlots(a)+'</p>')+'<button class="btn pri" data-bc-recruit="1">'+(state(a)?'Completa reclutamento':a.recruitLocked?'Reclutamento sospeso':'Recluta rinforzi')+'</button>'+(d&&!state(a)?'<button class="btn" data-bc-recruit="direct">'+esc(d[0])+' · '+d[1]+' influenza</button>':'')+'</section>'}
document.addEventListener('click',e=>{let b=e.target.closest&&e.target.closest('[data-bc-recruit]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();if(window.__tutChapter==='recruitment'&&(window.BCTutorialCurrentStep?.()?.task!=='recOpen'||b.dataset.bcRecruit!=='1'))return;if(b.dataset.bcRecruit==='direct')direct();else open()},true);
window.BCRecruitment=Object.freeze({html,open,pending:a=>!!state(a),legal,resolve,chart,count,outcome,resultTable,costFor,resultOptions,resultSummary});
})();

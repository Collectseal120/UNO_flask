var socket = io();

socket.on('connect', function() {
    console.log('Connected to the server');
    const roomName = localStorage.getItem('currentRoom');
    if (roomName) {
        socket.emit('join', { room: roomName });
        console.log(`Rejoined room: ${roomName}`);
        rejoinRoom();
    }
    socket.emit('my event', { data: 'I\'m connected!' });
});


socket.on('message', (message) => {
    console.log('Received message:', message);
});


socket.on('error', (data) => {
    console.error('Error:', data.message);
    alert(data.message); // Display the error message to the user
});

socket.on('round_over', (data) => {
    console.log('Round over:', data);
    const next_round_button = document.getElementById('next-round');
    next_round_button.style.display = 'block';

    const winnerNotification = document.createElement('div');
    winnerNotification.id = 'winner-notification';
    winnerNotification.textContent = `Round Winner: ${data.winner}`;
    winnerNotification.style.position = 'absolute';
    winnerNotification.style.top = '50%';
    winnerNotification.style.left = '50%';
    winnerNotification.style.transform = 'translate(-50%, -50%)';
    winnerNotification.style.fontSize = '4rem';
    winnerNotification.style.fontWeight = 'bold';
    winnerNotification.style.color = 'white';
    winnerNotification.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    winnerNotification.style.padding = '20px';
    winnerNotification.style.borderRadius = '10px';
    winnerNotification.style.opacity = '1';
    winnerNotification.style.transition = 'opacity 2s';
    winnerNotification.style.zIndex = '1000';

    document.body.appendChild(winnerNotification);

    setTimeout(() => {
        winnerNotification.style.opacity = '0';
        setTimeout(() => {
            winnerNotification.remove();
        }, 2000);
    }, 3000);
});



function rejoinRoom() {
    getHandCards();
    (async () => {
        const roomData = await getRoomData();
        console.log(roomData);
        if (roomData) {
            createPlayers(roomData.players)
            if(lastRoundPlayedCards.length <= 0){
                const playedCardsInfoButton = document.getElementById('played-cards-info-button');
                playedCardsInfoButton.style.display = 'none';
            }

            if(roomData.game_started) {
                const startButton = document.getElementById('start-game');
                startButton.style.display = 'none';
                const gameSettings = document.getElementById('game-settings');
                gameSettings.style.display = 'none';
            }
            roomData.game.played_cards.forEach(card => {
                createPlayedCard(card);
            });
            setTableTheme(roomData.game.played_cards[roomData.game.played_cards.length - 1]);
            if(!roomData.game.round_active && roomData.game_started){
                const next_round_button = document.getElementById('next-round');
                next_round_button.style.display = 'block';
            }
        } else {
            console.log('Failed to get room data');
        }
    })();

    fetch('/get_turn', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    }).then(response => {
        if (!response.ok) {
            throw new Error('Failed to fetch turn: ' + response.statusText);
        }
        return response.json();
    }).then(data => {
        applyTurnState(data);

    }).catch(error => {
        console.error('Error:', error);
    });
}

// The draw button turns into a "Pass Turn" button once no more cards can be drawn
function setDrawMode(mustPass) {
    const btn = document.getElementById('draw-card-button');
    if (!btn) return;
    btn.dataset.mode = mustPass ? 'pass' : 'draw';
    btn.textContent = mustPass ? 'Pass Turn' : 'Draw Card';
}

function applyTurnState(data) {
    const myTurn = !!(data && data.my_turn);
    document.getElementById('draw-card-button').disabled = !myTurn;
    document.getElementById('play-card-button').disabled = !myTurn;
    setDrawMode(myTurn && !!data.must_pass);
}

function passTurn() {
    fetch('/pass_turn', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to pass turn: ' + response.statusText);
        }
        return response.json();
    })
    .then(() => setDrawMode(false))
    .catch(error => {
        console.error('Error:', error);
    });
}

// Attach the drawCard function to a button
const drawCardButton = document.getElementById('draw-card-button');
if (drawCardButton) {
    drawCardButton.addEventListener('click', () => {
        if (drawCardButton.dataset.mode === 'pass') {
            passTurn();
            return;
        }
        fetch('/draw_card', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to draw a card: ' + response.statusText);
            }
            return response.json();
        })
        .then(data => {
            if (data.card) {
                console.log('You drew:', data.card);
                handCards.push(data.card);
                updateHandCards(handCards);
            } else {
                alert(data.error || 'An error occurred');
            }
            setDrawMode(!!data.must_pass);
        })
        .catch(error => {
            console.error('Error:', error);
        });
    });
}

function startGame() {
    const points_to_lose = document.getElementById('points-to-lose').value;
    const deck_size = document.getElementById('deck-size').value;
    fetch('/start_game', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'            
        },
        body: JSON.stringify({
            'points_to_lose': points_to_lose,
            'deck_size': deck_size
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to start game: ' + response.statusText);
        }
        return response.json();
    })
    .then(data => {
        if (data) {
            console.log('Game started successfully!');
            handCards = []
            clearHandCards();
        }
    })
    .catch(error => {
        console.error('Error:', error);
    });
}
document.getElementById('start-game').addEventListener('click', startGame);
document.getElementById('next-round').addEventListener('click', nextRound);

function nextRound() {
    const nextRoundButton = document.getElementById('next-round');
    nextRoundButton.style.display = 'none';
    fetch('/next_round', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to start round: ' + response.statusText);
        }
        return response.json();
    })
    .then(data => {
        if (data) {
            console.log('Round started successfully!');
            handCards = []
            clearHandCards();
        }
    })
    .catch(error => {
        console.error('Error:', error);
    });
}

socket.on('on_game_start', (data) => {
    const startButton = document.getElementById('start-game');
    startButton.style.display = 'none';
    const gameSettings = document.getElementById('game-settings');
    gameSettings.style.display = 'none';
});


let handCards = [];


socket.on('update_hand', () => {
    getHandCards();
});


function getHandCards() {
    fetch('/get_hand', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to fetch hand: ' + response.statusText);
        }
        return response.json();
    })
    .then(data => {
        if (data.hand) {
            console.log('Updated hand:', data.hand);
            handCards = data.hand;
            updateHandCards(handCards);
        } else {
            alert(data.error || 'An error occurred while updating the hand');
        }
    })
    .catch(error => {
        console.error('Error:', error);
    });
}


async function getRoomData() {
    try {
        const response = await fetch('/get_room', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch hand: ' + response.statusText);
        }

        const data = await response.json();

        return data;
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}


function updateHandCards(cards){
    const handCardContainer = document.getElementById('hand-cards');
    clearHandCards();

    cards.forEach((card) => {
        handCardContainer.appendChild(createCardElement(card));
    });
    fitHand();
}

// Cards always overlap a little, and overlap more the more cards are in the hand.
// If that still isn't enough to fit on screen, the overlap grows further.
function fitHand() {
    const container = document.getElementById('hand-cards');
    const cardEls = container.querySelectorAll('.card');
    const n = cardEls.length;
    if (n === 0) return;
    container.style.removeProperty('--overlap');
    if (n === 1) return;

    const cardW = cardEls[0].getBoundingClientRect().width;
    const available = window.innerWidth * 0.94 - 24;   // tray max-width minus padding

    // share of a card covered by its neighbour: 10% with 2 cards, +4% per extra card, max 80%
    const covered = Math.min(0.8, 0.1 + 0.04 * (n - 2));
    let step = cardW * (1 - covered);                  // visible width of every card but the last

    const maxStep = (available - cardW) / (n - 1);
    if (step > maxStep) step = Math.max(maxStep, cardW * 0.12);

    container.style.setProperty('--overlap', `${-(cardW - step)}px`);
}
window.addEventListener('resize', fitHand);

const colors = {'red': '#c40c00', 'blue': '#1254ab', 'green': '#328a10', 'yellow':'#e7d004', 'black':'#000000'};
const valueImages = {
    'skip': {'center': 'https://i.ibb.co/C5gFNZhf/unos-skip-image.png', 'bottom': 'https://i.ibb.co/C5gFNZhf/unos-skip-image.png', 'top': 'https://i.ibb.co/C5gFNZhf/unos-skip-image.png'},
    'draw_two': {'center': 'https://i.ibb.co/ymXCM9td/uno-plus-2.png', 'bottom': 'https://i.ibb.co/Xfy2sqrt/uno-plus-2-corners.png', 'top': 'https://i.ibb.co/Xfy2sqrt/uno-plus-2-corners.png'},
    'reverse': {'center': 'https://i.ibb.co/3yvn1cXz/uno-reverse.png', 'bottom': 'https://i.ibb.co/3yvn1cXz/uno-reverse.png', 'top': 'https://i.ibb.co/3yvn1cXz/uno-reverse.png'},
    'wild': {'center': 'https://i.ibb.co/chJLCJSm/wild-card.png','bottom': 'https://i.ibb.co/chJLCJSm/wild-card.png', 'top':'https://i.ibb.co/chJLCJSm/wild-card.png'},
    'wild_draw_four': {'center': 'https://i.ibb.co/tT2MFs10/4.png','bottom': 'https://i.ibb.co/D3gpqm4/4-corner.png', 'top':'https://i.ibb.co/D3gpqm4/4-corner.png'},
    '0': {'center': 'https://i.ibb.co/HfyPTRnJ/uno-0.png','bottom': 'https://i.ibb.co/HfyPTRnJ/uno-0.png', 'top':'https://i.ibb.co/HfyPTRnJ/uno-0.png'},
    '1': {'center': 'https://i.ibb.co/VWsY4J1F/uno-1.png', 'bottom': 'https://i.ibb.co/VWsY4J1F/uno-1.png', 'top':'https://i.ibb.co/VWsY4J1F/uno-1.png'},
    '2': {'center': 'https://i.ibb.co/LXy5wNXJ/uno-2.png','bottom': 'https://i.ibb.co/LXy5wNXJ/uno-2.png', 'top':'https://i.ibb.co/LXy5wNXJ/uno-2.png'},
    '3': {'center': 'https://i.ibb.co/9zKmqjT/uno-3.png','bottom': 'https://i.ibb.co/9zKmqjT/uno-3.png', 'top':'https://i.ibb.co/9zKmqjT/uno-3.png'},
    '4': {'center': 'https://i.ibb.co/RpwVxVjK/uno-4.png','bottom': 'https://i.ibb.co/RpwVxVjK/uno-4.png', 'top':'https://i.ibb.co/RpwVxVjK/uno-4.png'},
    '5': {'center': 'https://i.ibb.co/N2Rf9b0C/uno-5.png','bottom': 'https://i.ibb.co/N2Rf9b0C/uno-5.png', 'top':'https://i.ibb.co/N2Rf9b0C/uno-5.png'},
    '6': {'center': 'https://i.ibb.co/yn5TWxm7/uno-6.png','bottom': 'https://i.ibb.co/yn5TWxm7/uno-6.png', 'top':'https://i.ibb.co/yn5TWxm7/uno-6.png'},
    '7': {'center': 'https://i.ibb.co/BVvQTcw6/uno-7.png','bottom': 'https://i.ibb.co/BVvQTcw6/uno-7.png', 'top':'https://i.ibb.co/BVvQTcw6/uno-7.png'},
    '8': {'center': 'https://i.ibb.co/GfN6wntj/uno-8.png','bottom': 'https://i.ibb.co/GfN6wntj/uno-8.png', 'top':'https://i.ibb.co/GfN6wntj/uno-8.png'},
    '9': {'center': 'https://i.ibb.co/qYcmp1Wx/uno-9.png','bottom': 'https://i.ibb.co/qYcmp1Wx/uno-9.png', 'top':'https://i.ibb.co/qYcmp1Wx/uno-9.png'}
}
function createCardElement(card) {
    const cardElement = document.createElement('div');
    cardElement.className = 'card';
    cardElement.style.backgroundColor = colors[card.color]


    const cardValueImage = document.createElement('img');
    cardValueImage.src = valueImages[card.value].center
    cardValueImage.className = 'center-value';
    cardElement.appendChild(cardValueImage);

    const cardValueTopImage = document.createElement('img');
    cardValueTopImage.src = valueImages[card.value].top
    cardValueTopImage.className = 'top-left-value';
    cardElement.appendChild(cardValueTopImage);

    const cardValueBottomImage = document.createElement('img');
    cardValueBottomImage.src = valueImages[card.value].bottom
    cardValueBottomImage.className = 'bottom-right-value';
    cardElement.appendChild(cardValueBottomImage);


    if (card.isWild) {
        cardValueImage.style.width = 90 + '%';
        if(card.value == 'wild_draw_four'){
            cardValueBottomImage.style.width = 25 + '%';
            cardValueTopImage.style.width = 25 + '%';
        }
        else {
            cardValueBottomImage.style.width = 20 + '%';
            cardValueTopImage.style.width = 20 + '%';
        }
        cardElement.classList.add('wild-card');
        const colorPicker = document.createElement('div');
        colorPicker.className = 'color-picker';
        ['red', 'blue', 'green', 'yellow'].forEach(color => {
            const radioButton = document.createElement('input');
            radioButton.type = 'radio';
            radioButton.name = `wild-card-color-${card.value}`;
            radioButton.value = color;
            radioButton.id = `color-${color}-${card.value}`;

            const label = document.createElement('label');
            label.htmlFor = `color-${color}-${card.value}`;
            label.textContent = color;
            label.style.color = color;

            colorPicker.appendChild(radioButton);
            colorPicker.appendChild(label);
        });

        let selectedColor = null;
        colorPicker.addEventListener('change', (event) => {
            selectedColor = event.target.value;
            console.log('Selected color for wild card:', selectedColor);
            card.selectedColor = selectedColor; // Store the selected color in the card object
        });

        cardElement.appendChild(colorPicker);
    }

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'card-checkbox';
    //checkbox.style.visibility = 'hidden';
    cardElement.appendChild(checkbox);
    if (card.isSelected) {
        checkbox.checked = true;
        cardElement.classList.add('selected-card');
    }

    cardElement.setAttribute('data-value-card', JSON.stringify(card));
    
    function selected(checkbox){
        const selectedCards = handCards.filter(c => c.isSelected);
        if (checkbox.checked) {
            if (selectedCards.length === 0 || selectedCards.every(c => c.value === card.value)) {
                card.isSelected = true;
                card.selectionOrder = selectedCards.length + 1; // Track the order of selection
                console.log('Card selected:', card);
                cardElement.classList.add("selected-card")
            } else {
                card.isSelected = false;
                checkbox.checked = false;
                console.log('Card selection invalid, already selected:', selectedCards);
                console.log('HandCards:', handCards);
            }
        } else {
            card.isSelected = false;
            delete card.selectionOrder; // Remove the selection order when deselected
            console.log('Card deselected:', card);
            cardElement.classList.remove("selected-card")

            // Recalculate the selection order for remaining selected cards
            let order = 1;
            handCards.filter(c => c.isSelected).forEach(c => {
                c.selectionOrder = order++;
            });
        }
    }
    cardElement.addEventListener('click', (event) => {
        if(event.target == cardElement){
            checkbox.checked = !checkbox.checked
            selected(checkbox);
        }
    });

    checkbox.addEventListener('change', (event) => {
        selected(event.target);
    });

    return cardElement;
}

document.getElementById('play-card-button').addEventListener('click', function() {
    console.log(handCards);
    let selectedCards = handCards.filter(card => card.isSelected);
    if (selectedCards.length > 0) {
        const selectedOrder = selectedCards.sort((a, b) => a.selectionOrder - b.selectionOrder);
        console.log('Selected cards in order:', selectedOrder);

        // Check if any wild card is selected without a color
        const invalidWildCard = selectedOrder.find(card => card.isWild && !card.selectedColor);
        if (invalidWildCard) {
            console.error('Cannot play a wild card without selecting a color');
            alert('Please select a color for the wild card before playing.');
            return;
        }

        socket.emit('play_card', { cards: selectedCards }, (response) => {
            if (response) {
                handCards = handCards.filter(card => !card.isSelected);
                updateHandCards(handCards);
            } else {
                console.error('Invalid move');
            }
        });
    } else {
        console.error('No cards selected');
    }
});

function clearHandCards() {
    const handCardContainer = document.getElementById('hand-cards');
    while (handCardContainer.firstChild) {
        handCardContainer.removeChild(handCardContainer.firstChild);
    }
}


function createPlayedCard(card){
    const playedCardContainer = document.getElementById('top-card');
    const cardElement = document.createElement('div');
    cardElement.className = 'card';
    cardElement.style.backgroundColor = colors[card.color]

    const cardValueImage = document.createElement('img');
    cardValueImage.src = valueImages[card.value].center
    cardValueImage.className = 'center-value';
    cardElement.appendChild(cardValueImage);

    const cardValueTopImage = document.createElement('img');
    cardValueTopImage.src = valueImages[card.value].top
    cardValueTopImage.className = 'top-left-value';
    cardElement.appendChild(cardValueTopImage);

    const cardValueBottomImage = document.createElement('img');
    cardValueBottomImage.src = valueImages[card.value].bottom
    cardValueBottomImage.className = 'bottom-right-value';
    cardElement.appendChild(cardValueBottomImage);

    if(card.isWild) {
    
        cardValueImage.style.width = 90 + '%';
        if(card.value == 'wild_draw_four'){
            cardValueBottomImage.style.width = 25 + '%';
            cardValueTopImage.style.width = 25 + '%';
        }
        else {
            cardValueBottomImage.style.width = 20 + '%';
            cardValueTopImage.style.width = 20 + '%';
        }
    }

    function getRandomOffset(range) {
        return Math.floor(Math.random() * (range * 2 + 1)) - range;
    }

    const offsetX = getRandomOffset(20);
    const offsetY = getRandomOffset(5);
    cardElement.style.position = "absolute";
    const tilt = getRandomOffset(8);
    cardElement.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${tilt}deg)`;


    playedCardContainer.appendChild(cardElement);
}

let roundCards = [];

// Colour currently in play: a wild card's chosen colour, otherwise the card's own colour
function setTableTheme(card) {
    if (!card) return;
    const color = card.isWild ? (card.wildColor || card.selectedColor) : card.color;
    if (['red', 'blue', 'green', 'yellow'].includes(color)) {
        document.body.dataset.theme = color;
    }
}

socket.on('card_played', (data) => {
    console.log('Card played:', data.card);
    createPlayedCard(data.card);
    setTableTheme(data.card);
    roundCards.push(data.card);
})
// Short "UNO!" flash when a player is down to one card
socket.on('uno', (data) => {
    showUnoBanner(data && data.player);
});

function showUnoBanner(name) {
    document.querySelectorAll('.uno-banner').forEach(el => el.remove());
    const banner = document.createElement('div');
    banner.className = 'uno-banner';
    const text = document.createElement('div');
    text.className = 'uno-text';
    text.textContent = 'UNO!';
    banner.appendChild(text);
    if (name) {
        const who = document.createElement('div');
        who.className = 'uno-player';
        who.textContent = name;
        banner.appendChild(who);
    }
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 1800);
}

let lastRoundPlayedCards = [];
socket.on('next_turn', (data) => {
    lastRoundPlayedCards = roundCards;
    roundCards = [];
    const playerCardsInfoButton = document.getElementById('played-cards-info-button');
    playerCardsInfoButton.style.display = 'grid';

    highlightTurn(data.player);

    (async () => {
        const roomData = await getRoomData();
        if (roomData) {
            roomData.players.forEach(player => {
                updatePlayerData(player.id, player);
            });
            applyRoomState(roomData);
        } else {
            console.log('Failed to get room data');
        }
    })();
    fetch('/get_turn', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    }).then(response => {
        if (!response.ok) {
            throw new Error('Failed to fetch turn: ' + response.statusText);
        }
        return response.json();
    }).then(data => {
        applyTurnState(data);
    }).catch(error => {
        console.error('Error:', error);
    });
})

// Highlight the seat whose turn it is
function highlightTurn(playerId) {
    document.querySelectorAll('#player-container .player-body').forEach(body => {
        body.classList.toggle('player-turn', body.dataset.id == playerId);
    });
}

// Sync turn highlight + play direction (arrows in the middle of the table) from room data
function applyRoomState(roomData) {
    if (!roomData || !roomData.game) return;
    const arrows = document.getElementById('direction-arrows');
    if (arrows) arrows.classList.toggle('reversed', roomData.game.direction === -1);
    if (roomData.game_started && roomData.game.round_active) {
        const current = roomData.players[roomData.game.current_turn];
        if (current) highlightTurn(current.id);
    }
}

async function getPlayerData() {
    try {
        const response = await fetch('/get_player', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch hand: ' + response.statusText);
        }

        const data = await response.json();

        return data;
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

function rotatePlayers(players, clientId) {
    const index = players.findIndex(player => player.id === clientId);
    if (index === -1) return players; // Client not found, return original
    return players.slice(index).concat(players.slice(0, index));
}


// Seats around the table, depending on how many players there are (me is always bottom-left).
// Order follows the turn order, so it goes left -> top -> right.
const SEATS = {
    1: [],
    2: ['seat-top'],
    3: ['seat-left', 'seat-right'],
    4: ['seat-left', 'seat-top', 'seat-right'],
};

const MAX_FAN_CARDS = 12;

function buildFan(count) {
    const fan = document.createElement('div');
    fan.classList.add('hand-fan');
    const shown = Math.min(count, MAX_FAN_CARDS);
    for (let i = 0; i < shown; i++) {
        const mini = document.createElement('div');
        mini.classList.add('mini-card');
        fan.appendChild(mini);
    }
    return fan;
}

async function createPlayers(players) {
    clearPlayers();
    const playerData = await getPlayerData();
    if (!playerData) {
        console.log('Failed to get player data');
        return;
    }

    const rotatedPlayers = rotatePlayers(players, playerData.id);
    const seats = SEATS[players.length] || SEATS[4];
    const playerContainer = document.getElementById("player-container");

    rotatedPlayers.forEach((player, i) => {
        // Check if player with same id already exists
        if (playerContainer.querySelector(`.player-body[data-id="${player.id}"]`)) {
            return; // Skip creating this player
        }
        const isMe = player.id === playerData.id;

        const playerBody = document.createElement("div");
        playerBody.dataset.id = player.id;
        playerBody.classList.add('player-body');
        playerBody.classList.add(isMe ? 'seat-me' : (seats[i - 1] || 'seat-top'));

        // name tag (avatar + name)
        const head = document.createElement("div");
        head.classList.add("player-head");

        const nameTag = document.createElement("div");
        nameTag.classList.add("name-tag");
        const avatar = document.createElement("img");
        avatar.classList.add("avatar");
        avatar.src = player.avatar;
        avatar.alt = "";
        const nameText = document.createElement("span");
        nameText.classList.add("name-text");
        nameText.textContent = player.username;
        nameTag.appendChild(avatar);
        nameTag.appendChild(nameText);
        head.appendChild(nameTag);

        // turn bar
        const turnBar = document.createElement("div");
        turnBar.classList.add("turn-bar");
        head.appendChild(turnBar);

        // card counter
        const counter = document.createElement("div");
        counter.classList.add("card-counter");
        const backIcon = document.createElement("div");
        backIcon.classList.add("card-back-icon");
        const amount = document.createElement("span");
        amount.classList.add("card-amount");
        amount.textContent = player.cards_left;
        counter.appendChild(backIcon);
        counter.appendChild(amount);
        head.appendChild(counter);

        playerBody.appendChild(head);

        // opponents show a fanned hand of card backs
        if (!isMe) {
            playerBody.appendChild(buildFan(player.cards_left));
        }

        playerContainer.appendChild(playerBody);
    });

    // restore turn highlight and play direction
    const roomData = await getRoomData();
    if (roomData) applyRoomState(roomData);
}

function updatePlayerData(playerId, updatedData) {
    const playerBody = document.querySelector(`.player-body[data-id="${playerId}"]`);
    if (playerBody) {
        const playerCardAmount = playerBody.querySelector(".card-amount");
        const playerName = playerBody.querySelector(".name-text");
        const playerImage = playerBody.querySelector(".avatar");

        if (updatedData.cards_left !== undefined) {
            playerCardAmount.textContent = updatedData.cards_left;
            const oldFan = playerBody.querySelector(".hand-fan");
            if (oldFan) {
                oldFan.replaceWith(buildFan(updatedData.cards_left));
            }
        }
        if (updatedData.username !== undefined) {
            playerName.textContent = updatedData.username;
        }
        if (updatedData.avatar !== undefined) {
            playerImage.src = updatedData.avatar;
        }
    } else {
        console.log(`Player with ID ${playerId} not found.`);
    }
}

function clearPlayers(){
    const playerContainer = document.getElementById("player-container");
    while (playerContainer.firstChild) {
        playerContainer.removeChild(playerContainer.firstChild);
    }
}

socket.on("player_join_room", (room) => {
    createPlayers(room.players);
})


// ---------- Score sidebar ----------
// Green (no points) -> yellow -> red (at the points limit): the more points, the worse
function scoreColor(points, max) {
    const ratio = max > 0 ? Math.min(Math.max(points / max, 0), 1) : 0;
    return `hsl(${Math.round(120 * (1 - ratio))}, 80%, 40%)`;
}

function isSidebarOpen() {
    return document.getElementById('sidebar').style.transform === 'translateX(0%)';
}

async function renderSidebar() {
    const sidebarContent = document.getElementById('sidebar-content');
    const [roomData, me] = await Promise.all([getRoomData(), getPlayerData()]);
    if (!roomData) {
        console.log('Failed to get room data');
        return;
    }
    sidebarContent.replaceChildren(buildScorePanel(roomData, me ? me.id : null));
}

function buildScorePanel(roomData, myId) {
    const panel = document.createElement('div');
    panel.className = 'score-panel';
    panel.appendChild(buildScoreboard(roomData, myId));
    const rounds = Object.keys(roomData.game.rounds_played || {});
    if (rounds.length > 0) {
        panel.appendChild(buildRoundTable(roomData, rounds));
    }
    return panel;
}

// Live ranking of everyone in the room: lowest score on top
function buildScoreboard(roomData, myId) {
    const max = roomData.game.points_to_lose || 500;
    const board = document.createElement('div');
    board.className = 'scoreboard';

    const title = document.createElement('h3');
    title.textContent = 'Scores';
    board.appendChild(title);

    const hint = document.createElement('div');
    hint.className = 'scoreboard-hint';
    hint.textContent = `Fewer points is better. Out at ${max}.`;
    board.appendChild(hint);

    const sorted = [...roomData.players].sort((x, y) => x.points - y.points);
    let rank = 0;
    sorted.forEach((player, i) => {
        if (i === 0 || player.points !== sorted[i - 1].points) rank = i + 1;
        const color = scoreColor(player.points, max);
        const pct = Math.min(player.points / max, 1) * 100;

        const row = document.createElement('div');
        row.className = 'score-row';
        if (player.id === myId) row.classList.add('score-me');

        const rankEl = document.createElement('span');
        rankEl.className = 'score-rank';
        rankEl.textContent = rank;

        const avatar = document.createElement('img');
        avatar.className = 'score-avatar';
        avatar.src = player.avatar;
        avatar.alt = '';

        const name = document.createElement('span');
        name.className = 'score-name';
        name.textContent = player.id === myId ? `${player.username} (you)` : player.username;

        const points = document.createElement('span');
        points.className = 'score-points';
        points.style.backgroundColor = color;
        points.textContent = player.points;

        const bar = document.createElement('div');
        bar.className = 'score-bar';
        const fill = document.createElement('div');
        fill.className = 'score-bar-fill';
        fill.style.width = `${pct}%`;
        fill.style.backgroundColor = color;
        bar.appendChild(fill);

        row.append(rankEl, avatar, name, points, bar);
        board.appendChild(row);
    });
    return board;
}

// Points per round, same colour scale
function buildRoundTable(roomData, rounds) {
    const max = (roomData.game.points_to_lose || 500) / 4;
    const table = document.createElement('table');
    table.classList.add('player-score-table');

    const headerRow = document.createElement('tr');
    const roundHeader = document.createElement('th');
    roundHeader.textContent = 'Round';
    headerRow.appendChild(roundHeader);
    roomData.players.forEach(player => {
        const th = document.createElement('th');
        th.textContent = player.username;
        headerRow.appendChild(th);
    });
    table.appendChild(headerRow);

    rounds.forEach(round => {
        const row = document.createElement('tr');
        const roundCell = document.createElement('td');
        roundCell.textContent = `Round ${round}`;
        row.appendChild(roundCell);
        roomData.players.forEach(player => {
            const score = roomData.game.rounds_played[round][player.id] || 0;
            const cell = document.createElement('td');
            cell.textContent = score;
            cell.style.backgroundColor = scoreColor(score, max);
            cell.style.color = '#fff';
            row.appendChild(cell);
        });
        table.appendChild(row);
    });
    return table;
}

document.getElementById('sidebar-button').addEventListener('click', function() {
    const sidebar = document.getElementById('sidebar');
    if (isSidebarOpen()) {
        sidebar.style.transform = 'translateX(100%)';
    } else {
        sidebar.style.transform = 'translateX(0%)';
        renderSidebar();
    }
});

// keep the sidebar current while it is open
socket.on('scores_updated', () => { if (isSidebarOpen()) renderSidebar(); });
socket.on('player_join_room', () => { if (isSidebarOpen()) renderSidebar(); });

socket.on('game_over', (data) => {
    const winnerNotification = document.getElementById('winner-notification');
    if (winnerNotification) {
        winnerNotification.remove();
    }
    const winnerSign = document.createElement('div');
    winnerSign.textContent = `Winner: ${data.winner}`;
    winnerSign.style.position = 'absolute';
    winnerSign.style.top = '50%';
    winnerSign.style.left = '50%';
    winnerSign.style.transform = 'translate(-50%, -50%)';
    winnerSign.style.fontSize = '5rem';
    winnerSign.style.fontWeight = 'bold';
    winnerSign.style.color = 'gold';
    winnerSign.style.textShadow = '0 0 20px gold, 0 0 30px orange, 0 0 40px red';
    winnerSign.style.animation = 'float 3s ease-in-out infinite, fadeOut 5s forwards';
    winnerSign.style.zIndex = '1000';

    document.body.appendChild(winnerSign);

    setTimeout(() => {
        winnerSign.remove();
    }, 5000);

    // Add keyframes for animations
    const styleSheet = document.styleSheets[0];
    styleSheet.insertRule(`
    @keyframes float {
        0%, 100% { transform: translate(-50%, -50%) translateY(0); }
        50% { transform: translate(-50%, -50%) translateY(-20px); }
    }`, styleSheet.cssRules.length);

    styleSheet.insertRule(`
    @keyframes fadeOut {
        0% { opacity: 1; }
        100% { opacity: 0; }
    }`, styleSheet.cssRules.length);

    const startButton = document.getElementById('start-game');
    startButton.style.display = 'block';
    const nextRoundButton = document.getElementById('next-round');
    nextRoundButton.style.display = 'none';
    const gameSettings = document.getElementById('game-settings');
    gameSettings.style.display = 'flex';

});


function createDisplayCard(card){
    const cardElement = document.createElement('div');
    cardElement.className = 'card';
    cardElement.style.backgroundColor = colors[card.color]

    const cardValueImage = document.createElement('img');
    cardValueImage.src = valueImages[card.value].center
    cardValueImage.className = 'center-value';
    cardElement.appendChild(cardValueImage);

    const cardValueTopImage = document.createElement('img');
    cardValueTopImage.src = valueImages[card.value].top
    cardValueTopImage.className = 'top-left-value';
    cardElement.appendChild(cardValueTopImage);

    const cardValueBottomImage = document.createElement('img');
    cardValueBottomImage.src = valueImages[card.value].bottom
    cardValueBottomImage.className = 'bottom-right-value';
    cardElement.appendChild(cardValueBottomImage);

    if(card.isWild) {
    
        cardValueImage.style.width = 90 + '%';
        if(card.value == 'wild_draw_four'){
            cardValueBottomImage.style.width = 25 + '%';
            cardValueTopImage.style.width = 25 + '%';
        }
        else {
            cardValueBottomImage.style.width = 20 + '%';
            cardValueTopImage.style.width = 20 + '%';
        }
    }

    return cardElement
}

document.getElementById('played-cards-info-button').addEventListener('click', function() {
    const playedCardsInfo = document.getElementById('played-cards-info');
    const playedCardsInfoButton = document.getElementById('played-cards-info-button');
    if (playedCardsInfo.style.display === 'none' && lastRoundPlayedCards.length > 0) {
        playedCardsInfo.style.display = 'flex';
        playedCardsInfoButton.style.borderRadius = '20px 0px 0px 20px';
        lastRoundPlayedCards.forEach(card => {
            const cardElement = createDisplayCard(card);
            cardElement.style.transform = 'translate(0, 0) scale(0.5)';
            cardElement.style.zIndex = '10';
            playedCardsInfo.appendChild(cardElement);
        });
    }
    else if (playedCardsInfo.style.display === 'flex') {
        playedCardsInfo.style.display = 'none';
        playedCardsInfoButton.style.borderRadius = '20px';
        while (playedCardsInfo.firstChild) {
            playedCardsInfo.removeChild(playedCardsInfo.firstChild);
        }
    }
});
        
socket.on('next_round' , (data) => {
    const next_round_button = document.getElementById('next-round');
    next_round_button.style.display = 'none';
});
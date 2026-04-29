let seatsData = [];
let selectedSeatId = null;

document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAuth()) return;
    
    await loadSeats();
    setupEvents();
});

async function loadSeats() {
    try {
        const result = await api.seats.getAll();
        seatsData = result.data;
        document.getElementById('availableCount').textContent = result.availableCount;
        renderSeatMap();
    } catch (error) {
        showMessage('加载座位信息失败', 'error');
    }
}

function renderSeatMap() {
    const seatMap = document.getElementById('seatMap');
    
    seatMap.innerHTML = `
        <div class="seat-row">
            ${renderSeat(0)}
            ${renderSeat(1)}
            <div class="seat-aisle"></div>
            ${renderSeat(2)}
            ${renderSeat(3)}
            ${renderSeat(4)}
        </div>
        <div class="seat-row">
            ${renderSeat(5)}
            ${renderSeat(6)}
            <div class="seat-aisle"></div>
            ${renderSeat(7)}
            ${renderSeat(8)}
            ${renderSeat(9)}
        </div>
    `;

    const seatBtns = document.querySelectorAll('.seat-map-btn');
    seatBtns.forEach(btn => {
        if (btn.classList.contains('available')) {
            btn.addEventListener('click', function() {
                selectSeat(this.dataset.id, parseInt(this.dataset.number));
            });
        }
    });
}

function renderSeat(index) {
    if (index >= seatsData.length) {
        return '<div class="seat-empty"></div>';
    }

    const seat = seatsData[index];
    const isSelected = selectedSeatId === seat.id;
    const statusClass = isSelected ? 'selected' : seat.status;
    
    return `
        <button class="seat-map-btn ${statusClass}" 
                data-id="${seat.id}" 
                data-number="${seat.number}"
                ${seat.status === 'occupied' ? 'disabled' : ''}>
            <div class="seat-number">${seat.number}</div>
            <div class="seat-label">桌</div>
        </button>
    `;
}

function selectSeat(seatId, seatNumber) {
    if (selectedSeatId === seatId) {
        selectedSeatId = null;
        hideSelectedDisplay();
    } else {
        selectedSeatId = seatId;
        showSelectedDisplay(seatNumber);
    }
    renderSeatMap();
}

function showSelectedDisplay(seatNumber) {
    const display = document.getElementById('selectedSeatDisplay');
    const seatText = document.getElementById('selectedSeat');
    
    seatText.textContent = seatNumber;
    display.style.display = 'flex';
}

function hideSelectedDisplay() {
    const display = document.getElementById('selectedSeatDisplay');
    display.style.display = 'none';
}

function setupEvents() {
    const confirmBtn = document.getElementById('confirmSeatBtn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async function() {
            if (!selectedSeatId) {
                showMessage('请先选择一个座位', 'error');
                return;
            }

            this.disabled = true;
            this.textContent = '确认中...';

            try {
                const selectedSeat = seatsData.find(s => s.id === selectedSeatId);
                storage.set('selectedSeat', selectedSeat);
                showMessage(`已选择 ${selectedSeat.number} 号桌，快去点单吧！`);
                setTimeout(() => {
                    window.location.href = 'menu.html';
                }, 1500);
            } catch (error) {
                showMessage(error.message || '选择失败，请重试', 'error');
                this.disabled = false;
                this.textContent = '确认选择';
            }
        });
    }
}

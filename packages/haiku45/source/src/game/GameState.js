export var GamePhase;
(function (GamePhase) {
    GamePhase["MENU"] = "menu";
    GamePhase["PLAYING"] = "playing";
    GamePhase["PAUSED"] = "paused";
    GamePhase["FINISHED"] = "finished";
})(GamePhase || (GamePhase = {}));
export function createGameState() {
    const savedBestTime = localStorage.getItem('skyflow_best_time');
    return {
        phase: GamePhase.MENU,
        startTime: 0,
        pausedTime: 0,
        elapsedTime: 0,
        bestTime: savedBestTime ? parseFloat(savedBestTime) : null,
        currentCheckpoint: 0
    };
}

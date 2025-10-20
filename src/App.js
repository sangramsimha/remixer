import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

const TETROMINOES = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    color: '#4dd5ff'
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#4b6cb7'
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#f7b733'
  },
  O: {
    shape: [
      [1, 1],
      [1, 1]
    ],
    color: '#f5f749'
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    color: '#4caf50'
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    color: '#d66bff'
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    color: '#ff6b6b'
  }
};

const SCORE_TABLE = [0, 100, 300, 500, 800];

const createBoard = () =>
  Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));

const getRandomPiece = () => {
  const tetrominoKeys = Object.keys(TETROMINOES);
  const randomKey = tetrominoKeys[Math.floor(Math.random() * tetrominoKeys.length)];
  const { shape, color } = TETROMINOES[randomKey];
  return {
    shape: shape.map((row) => row.slice()),
    color
  };
};

const rotateMatrix = (matrix) => {
  const height = matrix.length;
  const width = matrix[0].length;
  const rotated = Array.from({ length: width }, () => Array(height).fill(0));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      rotated[x][height - 1 - y] = matrix[y][x];
    }
  }

  return rotated;
};

const clearCompletedLines = (board) => {
  let linesCleared = 0;
  const newBoard = [];

  for (let y = 0; y < board.length; y += 1) {
    const row = board[y];
    if (row.every((cell) => cell !== null)) {
      linesCleared += 1;
      newBoard.unshift(Array(board[0].length).fill(null));
    } else {
      newBoard.push(row);
    }
  }

  return { board: newBoard, linesCleared };
};

function App() {
  const [board, setBoard] = useState(createBoard);
  const [currentPiece, setCurrentPiece] = useState(null);
  const [position, setPosition] = useState({ x: 3, y: 0 });
  const [nextPiece, setNextPiece] = useState(getRandomPiece);
  const [score, setScore] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [level, setLevel] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [dropTime, setDropTime] = useState(800);

  const checkCollision = useCallback(
    (shape, offsetX, offsetY, testBoard) => {
      const boardToCheck = testBoard || board;

      for (let y = 0; y < shape.length; y += 1) {
        for (let x = 0; x < shape[y].length; x += 1) {
          if (shape[y][x]) {
            const newX = offsetX + x;
            const newY = offsetY + y;

            if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
              return true;
            }

            if (newY >= 0 && boardToCheck[newY][newX]) {
              return true;
            }
          }
        }
      }

      return false;
    },
    [board]
  );

  const handleLineClear = useCallback(
    (lines) => {
      if (!lines) {
        return;
      }

      setScore((prevScore) => prevScore + SCORE_TABLE[lines] * level);
      setLinesCleared((prevLines) => {
        const newTotal = prevLines + lines;
        const newLevel = Math.floor(newTotal / 10) + 1;
        setLevel(newLevel);
        setDropTime(Math.max(100, 800 - (newLevel - 1) * 70));
        return newTotal;
      });
    },
    [level]
  );

  const lockPiece = useCallback(
    (overridePosition) => {
      if (!currentPiece) {
        return;
      }

      const pos = overridePosition || position;
      let linesFromLock = 0;
      let boardAfterLock = board;

      setBoard((prevBoard) => {
        const boardCopy = prevBoard.map((row) => row.slice());

        currentPiece.shape.forEach((row, y) => {
          row.forEach((value, x) => {
            if (value) {
              const boardY = pos.y + y;
              const boardX = pos.x + x;

              if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
                boardCopy[boardY][boardX] = currentPiece.color;
              }
            }
          });
        });

        const result = clearCompletedLines(boardCopy);
        linesFromLock = result.linesCleared;
        boardAfterLock = result.board;
        return result.board;
      });

      if (pos.y <= 0) {
        setIsGameOver(true);
        setIsRunning(false);
        setCurrentPiece(null);
        return;
      }

      if (linesFromLock) {
        handleLineClear(linesFromLock);
      }

      const incomingPiece = nextPiece;
      const spawnX = Math.floor((BOARD_WIDTH - incomingPiece.shape[0].length) / 2);
      const spawnY = 0;

      if (checkCollision(incomingPiece.shape, spawnX, spawnY, boardAfterLock)) {
        setIsGameOver(true);
        setIsRunning(false);
        setCurrentPiece(null);
        return;
      }

      setCurrentPiece(incomingPiece);
      setPosition({ x: spawnX, y: spawnY });
      setNextPiece(getRandomPiece());
    },
    [checkCollision, currentPiece, handleLineClear, nextPiece, position]
  );

  const movePieceDown = useCallback(() => {
    if (!currentPiece) {
      return;
    }

    const newY = position.y + 1;
    if (!checkCollision(currentPiece.shape, position.x, newY)) {
      setPosition((prev) => ({ ...prev, y: prev.y + 1 }));
    } else {
      lockPiece();
    }
  }, [checkCollision, currentPiece, lockPiece, position.x, position.y]);

  const movePieceHorizontally = useCallback(
    (direction) => {
      if (!currentPiece) {
        return;
      }

      const newX = position.x + direction;
      if (!checkCollision(currentPiece.shape, newX, position.y)) {
        setPosition((prev) => ({ ...prev, x: prev.x + direction }));
      }
    },
    [checkCollision, currentPiece, position.x, position.y]
  );

  const rotatePiece = useCallback(() => {
    if (!currentPiece) {
      return;
    }

    const rotatedShape = rotateMatrix(currentPiece.shape);
    const kickOptions = [0, -1, 1, -2, 2];

    for (const kick of kickOptions) {
      if (!checkCollision(rotatedShape, position.x + kick, position.y)) {
        setCurrentPiece((prevPiece) => (prevPiece ? { ...prevPiece, shape: rotatedShape } : prevPiece));
        if (kick !== 0) {
          setPosition((prev) => ({ ...prev, x: prev.x + kick }));
        }
        return;
      }
    }
  }, [checkCollision, currentPiece, position.x, position.y]);

  const hardDrop = useCallback(() => {
    if (!currentPiece) {
      return;
    }

    let dropY = position.y;
    while (!checkCollision(currentPiece.shape, position.x, dropY + 1)) {
      dropY += 1;
    }

    lockPiece({ x: position.x, y: dropY });
  }, [checkCollision, currentPiece, lockPiece, position.x, position.y]);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }

    const interval = setInterval(() => {
      movePieceDown();
    }, dropTime);

    return () => clearInterval(interval);
  }, [dropTime, isRunning, movePieceDown]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (isGameOver || !isRunning) {
        return;
      }

      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          movePieceHorizontally(-1);
          break;
        case 'ArrowRight':
          event.preventDefault();
          movePieceHorizontally(1);
          break;
        case 'ArrowDown':
          event.preventDefault();
          movePieceDown();
          break;
        case 'ArrowUp':
          event.preventDefault();
          rotatePiece();
          break;
        case ' ': // Space bar for hard drop
          event.preventDefault();
          hardDrop();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hardDrop, isGameOver, isRunning, movePieceDown, movePieceHorizontally, rotatePiece]);

  const startGame = () => {
    const firstPiece = getRandomPiece();
    const secondPiece = getRandomPiece();
    const spawnX = Math.floor((BOARD_WIDTH - firstPiece.shape[0].length) / 2);

    setBoard(createBoard());
    setCurrentPiece(firstPiece);
    setNextPiece(secondPiece);
    setPosition({ x: spawnX, y: 0 });
    setScore(0);
    setLinesCleared(0);
    setLevel(1);
    setDropTime(800);
    setIsGameOver(false);
    setIsRunning(true);
  };

  const togglePause = () => {
    if (isGameOver || !currentPiece) {
      return;
    }

    setIsRunning((prev) => !prev);
  };

  const displayBoard = useMemo(() => {
    const boardCopy = board.map((row) => row.slice());

    if (currentPiece) {
      currentPiece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value) {
            const boardY = position.y + y;
            const boardX = position.x + x;

            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              boardCopy[boardY][boardX] = currentPiece.color;
            }
          }
        });
      });
    }

    return boardCopy;
  }, [board, currentPiece, position.x, position.y]);

  const isPaused = !isRunning && !isGameOver && currentPiece;

  return (
    <div className="app">
      <header className="header">
        <h1>Tetris on Scratch</h1>
        <p>Stack the falling tetrominoes to clear lines and climb the levels.</p>
      </header>

      <div className="game-wrapper">
        <div className="board" role="grid" aria-label="Tetris board">
          {displayBoard.map((row, y) => (
            <div className="board-row" key={`row-${y}`} role="row">
              {row.map((cell, x) => (
                <div
                  className="board-cell"
                  key={`cell-${x}-${y}`}
                  role="gridcell"
                  style={{ backgroundColor: cell || 'transparent', borderColor: cell ? '#1f1f1f' : 'rgba(255, 255, 255, 0.08)' }}
                />
              ))}
            </div>
          ))}
        </div>

        <aside className="sidebar">
          <div className="panel">
            <h2>Stats</h2>
            <dl>
              <div className="stat">
                <dt>Score</dt>
                <dd>{score}</dd>
              </div>
              <div className="stat">
                <dt>Level</dt>
                <dd>{level}</dd>
              </div>
              <div className="stat">
                <dt>Lines</dt>
                <dd>{linesCleared}</dd>
              </div>
            </dl>
          </div>

          <div className="panel">
            <h2>Next Piece</h2>
            <div className="next-piece" role="presentation">
              {nextPiece.shape.map((row, y) => (
                <div className="next-row" key={`next-row-${y}`}>
                  {row.map((value, x) => (
                    <div
                      className="next-cell"
                      key={`next-cell-${x}-${y}`}
                      style={{ backgroundColor: value ? nextPiece.color : 'transparent' }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="panel controls">
            <button type="button" onClick={startGame} className="control-button">
              {isGameOver || !currentPiece ? 'Start Game' : 'Restart Game'}
            </button>
            <button type="button" onClick={togglePause} className="control-button" disabled={!currentPiece || isGameOver}>
              {isPaused ? 'Resume' : 'Pause'}
            </button>
            {isGameOver && <p className="status-message">Game Over! Press Start to try again.</p>}
            {isPaused && <p className="status-message">Paused</p>}
          </div>

          <div className="panel instructions">
            <h2>Controls</h2>
            <ul>
              <li>⬅️ / ➡️ — Move left and right</li>
              <li>⬇️ — Soft drop</li>
              <li>⬆️ — Rotate</li>
              <li>Space — Hard drop</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;

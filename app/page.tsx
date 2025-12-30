'use client';

import { useState, useEffect } from 'react';

const CLASSES = [
  { name: 'エルフ', color: 'from-green-400 to-emerald-500', textColor: 'text-green-900' },
  { name: 'ロイヤル', color: 'from-yellow-300 to-amber-400', textColor: 'text-amber-900' },
  { name: 'ビショップ', color: 'from-gray-200 to-gray-300', textColor: 'text-gray-800' },
  { name: 'ナイトメア', color: 'from-rose-400 to-pink-500', textColor: 'text-rose-900' },
  { name: 'ドラゴン', color: 'from-red-400 to-rose-500', textColor: 'text-red-900' },
  { name: 'ネメシス', color: 'from-cyan-300 to-blue-400', textColor: 'text-cyan-900' },
  { name: 'ウィッチ', color: 'from-indigo-300 to-purple-400', textColor: 'text-indigo-900' },
];

interface MatchRecord {
  wins: number;
  losses: number;
}

interface Deck {
  id: string;
  name: string;
  records: {
    [className: string]: MatchRecord;
  };
}

interface HistoryEntry {
  type: 'win' | 'loss';
  className: string;
  deckId: string;
  timestamp: number;
}

export default function Home() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [editingDeckName, setEditingDeckName] = useState('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // LocalStorageからデータを読み込む
  useEffect(() => {
    const saved = localStorage.getItem('shadowverse-decks');
    if (saved) {
      const loadedDecks = JSON.parse(saved);
      setDecks(loadedDecks);
      if (loadedDecks.length > 0) {
        setCurrentDeckId(loadedDecks[0].id);
      }
    }
    setIsLoaded(true);
  }, []);

  // データをLocalStorageに保存
  useEffect(() => {
    // 初回ロード完了後のみLocalStorageを更新
    if (!isLoaded) return;

    if (decks.length > 0) {
      localStorage.setItem('shadowverse-decks', JSON.stringify(decks));
    } else {
      // 全てのデッキが削除された場合はLocalStorageもクリア
      localStorage.removeItem('shadowverse-decks');
    }
  }, [decks, isLoaded]);

  const createDeck = () => {
    if (!newDeckName.trim()) return;

    const newDeck: Deck = {
      id: Date.now().toString(),
      name: newDeckName,
      records: {},
    };

    CLASSES.forEach(cls => {
      newDeck.records[cls.name] = { wins: 0, losses: 0 };
    });

    setDecks([...decks, newDeck]);
    setCurrentDeckId(newDeck.id);
    setNewDeckName('');
  };

  const deleteDeck = (deckId: string) => {
    if (!confirm('このデッキを削除しますか？')) return;

    const newDecks = decks.filter(d => d.id !== deckId);
    setDecks(newDecks);

    if (currentDeckId === deckId) {
      setCurrentDeckId(newDecks.length > 0 ? newDecks[0].id : null);
      setHistory([]); // 履歴をクリア
    }
  };

  // デッキ切り替え時に履歴をクリア
  const changeDeck = (deckId: string) => {
    setCurrentDeckId(deckId);
    setHistory([]);
  };

  const startEditDeck = (deck: Deck) => {
    setEditingDeckId(deck.id);
    setEditingDeckName(deck.name);
  };

  const saveEditDeck = () => {
    if (!editingDeckId || !editingDeckName.trim()) return;

    setDecks(decks.map(d =>
      d.id === editingDeckId ? { ...d, name: editingDeckName } : d
    ));
    setEditingDeckId(null);
    setEditingDeckName('');
  };

  const addWin = (className: string) => {
    if (!currentDeckId) return;

    // 履歴に追加（最大5件）
    const newEntry: HistoryEntry = {
      type: 'win',
      className,
      deckId: currentDeckId,
      timestamp: Date.now(),
    };
    setHistory(prev => [...prev.slice(-4), newEntry]);

    setDecks(decks.map(deck => {
      if (deck.id === currentDeckId) {
        return {
          ...deck,
          records: {
            ...deck.records,
            [className]: {
              ...deck.records[className],
              wins: deck.records[className].wins + 1,
            },
          },
        };
      }
      return deck;
    }));
  };

  const addLoss = (className: string) => {
    if (!currentDeckId) return;

    // 履歴に追加（最大5件）
    const newEntry: HistoryEntry = {
      type: 'loss',
      className,
      deckId: currentDeckId,
      timestamp: Date.now(),
    };
    setHistory(prev => [...prev.slice(-4), newEntry]);

    setDecks(decks.map(deck => {
      if (deck.id === currentDeckId) {
        return {
          ...deck,
          records: {
            ...deck.records,
            [className]: {
              ...deck.records[className],
              losses: deck.records[className].losses + 1,
            },
          },
        };
      }
      return deck;
    }));
  };

  const undo = () => {
    if (history.length === 0) return;

    const lastEntry = history[history.length - 1];

    // 履歴から削除
    setHistory(prev => prev.slice(0, -1));

    // 操作を取り消す
    setDecks(decks.map(deck => {
      if (deck.id === lastEntry.deckId) {
        return {
          ...deck,
          records: {
            ...deck.records,
            [lastEntry.className]: {
              ...deck.records[lastEntry.className],
              wins: lastEntry.type === 'win'
                ? Math.max(0, deck.records[lastEntry.className].wins - 1)
                : deck.records[lastEntry.className].wins,
              losses: lastEntry.type === 'loss'
                ? Math.max(0, deck.records[lastEntry.className].losses - 1)
                : deck.records[lastEntry.className].losses,
            },
          },
        };
      }
      return deck;
    }));
  };

  const getCurrentDeck = () => decks.find(d => d.id === currentDeckId);

  const calculateStats = () => {
    const deck = getCurrentDeck();
    if (!deck) return { wins: 0, losses: 0, winRate: 0 };

    let totalWins = 0;
    let totalLosses = 0;

    Object.values(deck.records).forEach(record => {
      totalWins += record.wins;
      totalLosses += record.losses;
    });

    const total = totalWins + totalLosses;
    const winRate = total === 0 ? 0 : Math.round((totalWins / total) * 100);

    return { wins: totalWins, losses: totalLosses, winRate };
  };

  const currentDeck = getCurrentDeck();
  const stats = calculateStats();

  // デッキ選択画面
  if (!currentDeckId || isEditMode) {
    return (
      <main className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-6 md:p-8 border border-white/20">
            <h1 className="text-3xl md:text-4xl font-bold mb-8 text-center bg-linear-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              デッキ管理
            </h1>

            {/* 新規デッキ作成 */}
            <div className="mb-8 bg-white/5 p-6 rounded-xl border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">新規デッキ作成</h2>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && createDeck()}
                  placeholder="デッキ名を入力"
                  className="flex-1 px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={createDeck}
                  className="px-6 py-3 bg-linear-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  作成
                </button>
              </div>
            </div>

            {/* デッキリスト */}
            <div className="space-y-3">
              <h2 className="text-xl font-semibold text-white mb-4">デッキリスト</h2>
              {decks.length === 0 ? (
                <p className="text-white/60 text-center py-8">デッキがありません</p>
              ) : (
                decks.map(deck => (
                  <div
                    key={deck.id}
                    className="bg-white/5 p-4 rounded-xl border border-white/10 hover:bg-white/10 transition-all duration-200"
                  >
                    {editingDeckId === deck.id ? (
                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={editingDeckName}
                          onChange={(e) => setEditingDeckName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && saveEditDeck()}
                          className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          onClick={saveEditDeck}
                          className="px-4 py-2 bg-green-500 text-white font-semibold rounded-lg hover:bg-green-600 transition"
                        >
                          保存
                        </button>
                        <button
                          onClick={() => setEditingDeckId(null)}
                          className="px-4 py-2 bg-gray-500 text-white font-semibold rounded-lg hover:bg-gray-600 transition"
                        >
                          キャンセル
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-white">{deck.name}</h3>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              changeDeck(deck.id);
                              setIsEditMode(false);
                            }}
                            className="px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition"
                          >
                            選択
                          </button>
                          <button
                            onClick={() => startEditDeck(deck)}
                            className="px-4 py-2 bg-yellow-500 text-white font-semibold rounded-lg hover:bg-yellow-600 transition"
                          >
                            編集
                          </button>
                          <button
                            onClick={() => deleteDeck(deck.id)}
                            className="px-4 py-2 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 transition"
                          >
                            削除
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {currentDeckId && (
              <button
                onClick={() => setIsEditMode(false)}
                className="mt-8 w-full px-6 py-3 bg-linear-to-r from-gray-600 to-gray-700 text-white font-semibold rounded-lg hover:from-gray-700 hover:to-gray-800 transition-all duration-200"
              >
                戻る
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  // メイントラッカー画面
  return (
    <main className="min-h-screen bg-linear-to-br from-slate-900 via-purple-900 to-slate-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-4 md:p-8 border border-white/20">
          {/* ヘッダー */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4 flex-1">
              <button
                onClick={() => setIsEditMode(true)}
                className="p-2 md:p-3 bg-white/10 hover:bg-white/20 rounded-lg transition-all duration-200 text-white text-xl md:text-2xl"
              >
                ←
              </button>

              <div className="flex-1 max-w-md">
                <select
                  value={currentDeckId || ''}
                  onChange={(e) => changeDeck(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 appearance-none cursor-pointer hover:bg-white/20 transition"
                >
                  {decks.map(deck => (
                    <option key={deck.id} value={deck.id} className="bg-slate-800">
                      {deck.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={undo}
                disabled={history.length === 0}
                className={`p-2 md:p-3 rounded-lg transition-all duration-200 text-2xl md:text-3xl ${
                  history.length === 0
                    ? 'bg-white/5 text-white/30 cursor-not-allowed'
                    : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg hover:shadow-xl'
                }`}
                title={history.length > 0 ? `取り消し: ${history[history.length - 1].className} の ${history[history.length - 1].type === 'win' ? 'WIN' : 'LOSE'}` : '取り消しできる操作がありません'}
              >
                ↶
              </button>
            </div>

            <button
              onClick={() => setIsEditMode(true)}
              className="text-blue-400 hover:text-blue-300 font-semibold transition ml-4"
            >
              編集
            </button>
          </div>

          {/* 統計情報 */}
          <div className="grid grid-cols-3 gap-4 mb-8 text-center">
            <div className="bg-white/5 backdrop-blur p-4 rounded-xl border border-white/10">
              <div className="text-2xl md:text-3xl font-bold text-white">{stats.wins}</div>
              <div className="text-sm text-white/70">勝</div>
            </div>
            <div className="bg-white/5 backdrop-blur p-4 rounded-xl border border-white/10">
              <div className="text-2xl md:text-3xl font-bold text-white">{stats.losses}</div>
              <div className="text-sm text-white/70">敗</div>
            </div>
            <div className="bg-white/5 backdrop-blur p-4 rounded-xl border border-white/10">
              <div className="text-2xl md:text-3xl font-bold text-white">{stats.winRate}%</div>
              <div className="text-sm text-white/70">勝率</div>
            </div>
          </div>

          {/* クラス別カード */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {CLASSES.map(cls => {
              const record = currentDeck?.records[cls.name] || { wins: 0, losses: 0 };
              return (
                <div
                  key={cls.name}
                  className={`bg-linear-to-br ${cls.color} rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-4 transform hover:scale-105`}
                >
                  <h3 className={`text-lg md:text-xl font-bold mb-4 ${cls.textColor}`}>
                    {cls.name}
                  </h3>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => addWin(cls.name)}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      <div className="text-xs md:text-sm">WIN</div>
                      <div className="text-lg md:text-xl">{record.wins}</div>
                    </button>

                    <button
                      onClick={() => addLoss(cls.name)}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-2 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      <div className="text-xs md:text-sm">LOSE</div>
                      <div className="text-lg md:text-xl">{record.losses}</div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}

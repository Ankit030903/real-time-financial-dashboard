import { useState, useEffect, useRef } from 'react';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

import '../styles/Dashboard.css';





export default function Dashboard() {

  const [user, setUser] = useState(null);

  const [marketData, setMarketData] = useState({});

  const [priceHistory, setPriceHistory] = useState([]);

  const [query, setQuery] = useState('');

  const [aiResponse, setAiResponse] = useState(null);

  const [loading, setLoading] = useState(false);

  const [selectedSymbol, setSelectedSymbol] = useState('AAPL');

  const [portfolios, setPortfolios] = useState([]);

  const [sentiment, setSentiment] = useState(null);

  const [forecast, setForecast] = useState(null);

  const [activeTab, setActiveTab] = useState('market');

  const [alerts, setAlerts] = useState([]);

  const [notification, setNotification] = useState(null);

  const [wsConnected, setWsConnected] = useState(false);



  const wsRef = useRef(null);

  const reconnectTimeoutRef = useRef(null);
  const isManualClose = useRef(false);




  const symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA', 'AMZN'];






useEffect(() => {
  const token = localStorage.getItem('token');
  if (!token) return (window.location.href = '/login');

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    setUser({ email: payload.sub });
  } catch {
    localStorage.removeItem('token');
    window.location.href = '/login';
  }

  fetchPortfolios();
  connectWebSocket(selectedSymbol);

  return () => {
    if (wsRef.current) {
      isManualClose.current = true;
      wsRef.current.close();
      wsRef.current = null;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
  };
}, []);




useEffect(() => {
  if (!selectedSymbol) return;

  // Close old socket cleanly
  if (wsRef.current) {
    isManualClose.current = true;
    wsRef.current.close();
    wsRef.current = null;
  }

  setPriceHistory([]);
  setSentiment(null);
  setForecast(null);

  // Allow new connection
  isManualClose.current = false;
  connectWebSocket(selectedSymbol);

}, [selectedSymbol]);





  const connectWebSocket = (symbol) => {
  if (
    wsRef.current &&
    (wsRef.current.readyState === WebSocket.OPEN ||
     wsRef.current.readyState === WebSocket.CONNECTING)
  ) {
    return;
  }

  const ws = new WebSocket(`ws://127.0.0.1:8000/market/ws/${symbol}`);

  ws.onopen = () => {
    console.log(`✅ Connected to ${symbol}`);
    setWsConnected(true);
  };

  ws.onmessage = (e) => {
    const data = JSON.parse(e.data);

    setMarketData(prev => ({
      ...prev,
      [data.symbol]: data
    }));

    setPriceHistory(prev =>
      [...prev, {
        time: new Date(data.timestamp).toLocaleTimeString(),
        price: data.price,
        volume: data.volume
      }].slice(-30)
    );

    checkAlerts(data);
  };

  ws.onerror = () => {
    setWsConnected(false);
  };

  ws.onclose = () => {
    setWsConnected(false);

   
    if (!isManualClose.current) {
      reconnectTimeoutRef.current = setTimeout(() => {
        connectWebSocket(symbol);
      }, 3000);
    }
  };

  wsRef.current = ws;
};






  const fetchPortfolios = async () => {
  try {
    const token = localStorage.getItem("token");

    const res = await fetch("http://127.0.0.1:8000/portfolios/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setPortfolios(data);

    
    if (data.length > 0) {
      setSelectedPortfolio(data[0]);
    }

  } catch (err) {
    console.error("Failed to fetch portfolios", err);
  }
};




  const handleAIQuery = async () => {

    if (!query.trim()) return;

    setLoading(true);



    try {

      const token = localStorage.getItem('token');

      const res = await fetch('http://127.0.0.1:8000/ai/query', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

          Authorization: `Bearer ${token}`

        },

        body: JSON.stringify({ query, symbols: [selectedSymbol] })

      });

      setAiResponse(await res.json());

    } catch {

      setAiResponse({

        analysis: 'AI service unavailable',

        sentiment: 'neutral',

        risk_level: 'unknown'

      });

    } finally {

      setLoading(false);

    }

  };



  const fetchSentiment = async () => {

    const token = localStorage.getItem('token');

    const res = await fetch(`http://127.0.0.1:8000/ai/sentiment/${selectedSymbol}`, {

      headers: { Authorization: `Bearer ${token}` }

    });

    setSentiment(await res.json());

  };



  const fetchForecast = async () => {

    const token = localStorage.getItem('token');

    const res = await fetch(`http://127.0.0.1:8000/ai/forecast/${selectedSymbol}?days=7`, {

      headers: { Authorization: `Bearer ${token}` }

    });

    setForecast(await res.json());

  };



 



  const createAlert = () => {

    const price = marketData[selectedSymbol]?.price;

    const target = prompt(`Current price: $${price}\nSet alert price:`);

    if (!target) return;



    setAlerts(prev => [

      ...prev,

      { symbol: selectedSymbol, targetPrice: Number(target) }

    ]);



    showNotification(`Alert set at $${target}`, 'success');

  };



  const checkAlerts = (data) => {

    setAlerts(prev =>

      prev.filter(alert => {

        if (alert.symbol === data.symbol && data.price >= alert.targetPrice) {

          showNotification(`🚨 ${alert.symbol} hit $${alert.targetPrice}`, 'success');

          return false;

        }

        return true;

      })

    );

  };



  const showNotification = (msg, type = 'info') => {

    setNotification({ message: msg, type });

    setTimeout(() => setNotification(null), 3000);

  };



  const handleLogout = () => {

    localStorage.removeItem('token');

    wsRef.current?.close();

    window.location.href = '/login';

  };



  const currentData = marketData[selectedSymbol];

  return (
    <div className="dashboard-container">
      {/* Notification Toast */}
      {notification && (
        <div className={`notification-toast notification-${notification.type}`}>
          {notification.message}
        </div>
      )}

      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <div className="header-logo">📊</div>
            <div className="header-title-group">
              <h1>FinSight Engine</h1>
              <p>Real-Time Financial Insights Dashboard</p>
            </div>
          </div>
          
          <div className="header-right">
            <div className="user-info">
              <p>Signed in as</p>
              <p>{user?.email}</p>
            </div>
            {/* Connection Status Indicator */}
            <div style={{
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '600',
              backgroundColor: wsConnected ? '#10b981' : '#ef4444'
            }}>
              {wsConnected ? '🟢 Connected' : '🔴 Disconnected'}
            </div>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Tab Navigation */}
        <div className="tab-navigation">
          {['market', 'portfolio', 'ai', 'alerts'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`tab-button ${activeTab === tab ? 'active' : ''}`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Market Tab */}
        {activeTab === 'market' && (
          <>
            {/* Symbol Selector */}
            <div className="card">
              <h2 className="card-title">Select Symbol</h2>
              <div className="symbol-grid">
                {symbols.map(symbol => (
                  <button
                    key={symbol}
                    onClick={() => {
                      setSelectedSymbol(symbol);
                      setPriceHistory([]);
                      setSentiment(null);
                      setForecast(null);
                    }}
                    className={`symbol-button ${selectedSymbol === symbol ? 'active' : ''}`}
                  >
                    {symbol}
                  </button>
                ))}
              </div>
            </div>

            {/* Real-Time Price Card */}
            {currentData && (
              <div className="price-card">
                <div className="price-display">
                  <div className="price-left">
                    <h3>Live Price - {currentData.symbol}</h3>
                    <p className="price-main">${currentData.price}</p>
                    <div className="price-changes">
                      <span className={`price-change ${currentData.change >= 0 ? 'price-up' : 'price-down'}`}>
                        {currentData.change >= 0 ? '↑' : '↓'} ${Math.abs(currentData.change).toFixed(2)} ({currentData.change_percent}%)
                      </span>
                      <span className="price-timestamp">
                        {new Date(currentData.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <div className="price-right">
                    <p>Volume</p>
                    <p>{currentData.volume?.toLocaleString()}</p>
                    <div className="price-details">
                      <p>Bid: <span>${currentData.bid}</span></p>
                      <p>Ask: <span>${currentData.ask}</span></p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Charts Grid */}
            <div className="charts-grid">
              {/* Price Chart */}
              <div className="card">
                <h2 className="card-title">Price History (Live)</h2>
                {priceHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={priceHistory}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="time" stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                      <YAxis stroke="#9CA3AF" domain={['auto', 'auto']} style={{ fontSize: '12px' }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                        labelStyle={{ color: '#e5e7eb' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="price" 
                        stroke="#3b82f6" 
                        fillOpacity={1}
                        fill="url(#colorPrice)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="chart-waiting">
                    {wsConnected ? 'Waiting for real-time data...' : 'Connecting to data stream...'}
                  </div>
                )}
              </div>

              {/* Volume Chart */}
              <div className="card">
                <h2 className="card-title">Volume (Live)</h2>
                {priceHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={priceHistory}>
                      <defs>
                        <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="time" stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                      <YAxis stroke="#9CA3AF" style={{ fontSize: '12px' }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="volume" 
                        stroke="#10b981" 
                        fillOpacity={1}
                        fill="url(#colorVolume)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="chart-waiting">
                    {wsConnected ? 'Waiting for volume data...' : 'Connecting to data stream...'}
                  </div>
                )}
              </div>
            </div>

            {/* Market Analysis Actions */}
            <div className="actions-grid">
              <button onClick={fetchSentiment} className="action-button">
                <div className="action-button-icon">📊</div>
                <h3>Get Sentiment Analysis</h3>
                <p>AI-powered market sentiment</p>
              </button>

              <button onClick={fetchForecast} className="action-button">
                <div className="action-button-icon">🔮</div>
                <h3>Price Forecast</h3>
                <p>7-day price prediction</p>
              </button>
            </div>

            {/* Sentiment Display */}
            {sentiment && (
              <div className="card">
                <h2 className="card-title">Market Sentiment - {sentiment.symbol}</h2>
                <div className="sentiment-grid">
                  <div className="sentiment-box">
                    <p>Sentiment</p>
                    <p>{sentiment.sentiment}</p>
                  </div>
                  <div className="sentiment-box">
                    <p>Score</p>
                    <p>{(sentiment.score * 100).toFixed(0)}%</p>
                  </div>
                  <div className="sentiment-box">
                    <p>Volatility</p>
                    <p>{sentiment.volatility?.toFixed(2)}%</p>
                  </div>
                </div>
                <p className="sentiment-analysis">{sentiment.analysis}</p>
              </div>
            )}

            {/* Forecast Display */}
            {forecast && (
              <div className="card">
                <h2 className="card-title">7-Day Price Forecast</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={forecast.predictions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="day" stroke="#9CA3AF" />
                    <YAxis stroke="#9CA3AF" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    />
                    <Line type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
                <div className="forecast-info">
                  <div>
                    <span>Trend:</span>
                    <span>{forecast.trend}</span>
                  </div>
                  <div>
                    <span>Confidence:</span>
                    <span>{(forecast.confidence * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

{/* Portfolio Tab */}
{activeTab === 'portfolio' && (
  <PortfolioManagement
    portfolios={portfolios}
    setPortfolios={setPortfolios}
    currentUser={user}
    marketData={marketData}
    showNotification={showNotification}
  />
)}

        {/* AI Assistant Tab */}
        {activeTab === 'ai' && (
          <div className="card">
            <h2 className="card-title">🤖 AI Financial Assistant</h2>
            
            <div className="input-group">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAIQuery()}
                placeholder="Ask anything... e.g., 'Should I invest in tech stocks now?'"
                className="text-input"
              />
              <button
                onClick={handleAIQuery}
                disabled={loading}
                className="btn-primary"
              >
                {loading ? '⏳ Analyzing...' : '🚀 Ask AI'}
              </button>
            </div>

            {aiResponse && (
              <div className="ai-response">
                <div className="ai-analysis-box">
                  <h3 className="ai-analysis-title">
                    <span>💡</span> Analysis
                  </h3>
                  <p className="ai-analysis-text">{aiResponse.analysis}</p>
                </div>

                <div className="ai-metrics">
                  {aiResponse.sentiment && (
                    <div className="ai-metric-box">
                      <h3 className="ai-metric-label">Sentiment</h3>
                      <p className="ai-metric-value">{aiResponse.sentiment}</p>
                    </div>
                  )}

                  {aiResponse.risk_level && (
                    <div className="ai-metric-box">
                      <h3 className="ai-metric-label">Risk Level</h3>
                      <p className="ai-metric-value">{aiResponse.risk_level}</p>
                    </div>
                  )}
                </div>

                {aiResponse.recommendations && aiResponse.recommendations.length > 0 && (
                  <div className="ai-recommendations">
                    <h3 className="ai-recommendations-title">
                      <span>📋</span> Recommendations
                    </h3>
                    <ul>
                      {aiResponse.recommendations.map((rec, idx) => (
                        <li key={idx}>
                          <span>▸</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Alerts Tab */}
        {activeTab === 'alerts' && (
          <div className="card">
            <div className="alerts-header">
              <h2 className="card-title">Price Alerts</h2>
              <button onClick={createAlert} className="btn-create-alert">
                + Create Alert
              </button>
            </div>

            {alerts.length > 0 ? (
              <div className="alerts-list">
                {alerts.map((alert, idx) => (
                  <div key={idx} className="alert-item">
                    <div className="alert-info">
                      <p>{alert.symbol}</p>
                      <p>Alert at ${alert.targetPrice} (Current: ${alert.currentPrice})</p>
                    </div>
                    <button
                      onClick={() => setAlerts(alerts.filter((_, i) => i !== idx))}
                      className="btn-remove-alert"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="alerts-empty">
                No alerts set. Create one to get notified about price changes!
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


const PortfolioManagement = ({
  portfolios,
  setPortfolios,
  marketData,
  showNotification
}) => {
  const [selectedPortfolio, setSelectedPortfolio] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [stock, setStock] = useState({ symbol: '', quantity: '' });


  useEffect(() => {
    if (portfolios.length > 0 && !selectedPortfolio) {
      setSelectedPortfolio(portfolios[0]);
    }
  }, [portfolios]);


  useEffect(() => {
    if (selectedPortfolio) fetchHoldings();
  }, [selectedPortfolio]);

  const fetchHoldings = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `http://127.0.0.1:8000/portfolios/${selectedPortfolio.id}/holdings`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await res.json();
      setHoldings(data);
    } catch (err) {
      console.error('Failed to load holdings');
    }
  };


  
  const createPortfolio = async () => {
    if (!name.trim()) {
      showNotification('Enter portfolio name', 'error');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const res = await fetch('http://127.0.0.1:8000/portfolios/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name })
      });

      const data = await res.json();

      setPortfolios(prev => [...prev, data]);
      setSelectedPortfolio(data);
      setShowCreate(false);
      setName('');

      showNotification('Portfolio created successfully', 'success');
    } catch {
      showNotification('Failed to create portfolio', 'error');
    }
  };


  
  const addHolding = async () => {
    if (!stock.symbol || !stock.quantity) {
      showNotification('Enter symbol & quantity', 'error');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      await fetch(
        `http://127.0.0.1:8000/portfolios/${selectedPortfolio.id}/holdings`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            symbol: stock.symbol.toUpperCase(),
            quantity: Number(stock.quantity)
          })
        }
      );

      await fetchHoldings();
      setStock({ symbol: '', quantity: '' });
      setShowAdd(false);

      showNotification('Stock added successfully', 'success');
    } catch {
      showNotification('Failed to add stock', 'error');
    }
  };

  return (
    <div className="portfolio-management">

      {/* HEADER */}
      <div className="portfolio-header">
        <div>
          <h2 className="portfolio-title">My Portfolios</h2>
          <p className="portfolio-subtitle">
            Track and manage your investments
          </p>
        </div>
        <button
          className="btn-create-portfolio"
          onClick={() => setShowCreate(true)}
        >
          + Create Portfolio
        </button>
      </div>

      <div className="portfolio-container">

        {/* SIDEBAR */}
        <div className="portfolio-sidebar">
          <h4 className="sidebar-title">Portfolios</h4>
          <div className="portfolio-list">
            {portfolios.map(p => (
              <div
                key={p.id}
                className={`portfolio-item ${
                  selectedPortfolio?.id === p.id ? 'active' : ''
                }`}
                onClick={() => setSelectedPortfolio(p)}
              >
                <div className="portfolio-icon">📊</div>
                <div className="portfolio-info">
                  <h4>{p.name}</h4>
                  <p>{new Date(p.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MAIN */}
        <div className="portfolio-main">
          {selectedPortfolio ? (
            <>
              <div className="portfolio-summary">
                <h3>{selectedPortfolio.name}</h3>
                <button
                  className="btn-add-stock"
                  onClick={() => setShowAdd(true)}
                >
                  + Add Stock
                </button>
              </div>

              <div className="holdings-section">
                {holdings.length === 0 ? (
                  <div className="empty-holdings">
                    <p>No stocks added yet</p>
                  </div>
                ) : (
                  <div className="holdings-table">
                    <div className="table-header">
                      <div>Symbol</div>
                      <div>Qty</div>
                      <div>Price</div>
                      <div>Value</div>
                    </div>

                    {holdings.map(h => (
                      <div key={h.id} className="table-row">
                        <div>{h.symbol}</div>
                        <div>{h.quantity}</div>
                        <div>
                          ${marketData[h.symbol]?.price?.toFixed(2) || 0}
                        </div>
                        <div className="value-cell">
                          $
                          {(
                            (marketData[h.symbol]?.price || 0) *
                            h.quantity
                          ).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="no-selection">Select a portfolio</div>
          )}
        </div>
      </div>

      {/* CREATE MODAL */}
      {showCreate && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Create Portfolio</h3>
            <input
              className="modal-input"
              placeholder="Portfolio name"
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>
              <button className="btn-confirm" onClick={createPortfolio}>
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD STOCK MODAL */}
      {showAdd && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Add Stock</h3>
            <input
              className="modal-input"
              placeholder="Symbol"
              value={stock.symbol}
              onChange={e =>
                setStock({ ...stock, symbol: e.target.value })
              }
            />
            <input
              className="modal-input"
              type="number"
              placeholder="Quantity"
              value={stock.quantity}
              onChange={e =>
                setStock({ ...stock, quantity: e.target.value })
              }
            />
            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>
              <button className="btn-confirm" onClick={addHolding}>
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

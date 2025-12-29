import asyncio
import json
import websockets
from typing import Dict, List, Set
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime

from app.core.config import settings

class FinnhubWebSocketManager:
    """Manages WebSocket connections for real-time Finnhub market data"""
    
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
        self.finnhub_ws = None
        self.subscribed_symbols: Set[str] = set()
        self.latest_prices: Dict[str, dict] = {}
        self.is_connected = False
        
    async def connect_client(self, websocket: WebSocket, symbol: str):
        """Accept new client WebSocket connection"""
        await websocket.accept()
        
        if symbol not in self.active_connections:
            self.active_connections[symbol] = []
        
        self.active_connections[symbol].append(websocket)
        
        
        if not self.is_connected:
            await self.connect_to_finnhub()
        
        
        if symbol not in self.subscribed_symbols:
            await self.subscribe_to_finnhub(symbol)
        
       
        if symbol in self.latest_prices:
            await websocket.send_json(self.latest_prices[symbol])
        
        print(f"Client connected to {symbol}. Total: {len(self.active_connections[symbol])}")
    
    def disconnect_client(self, websocket: WebSocket, symbol: str):
        """Remove client WebSocket connection"""
        if symbol in self.active_connections:
            if websocket in self.active_connections[symbol]:
                self.active_connections[symbol].remove(websocket)
                print(f" Client disconnected from {symbol}")
            
            
            if len(self.active_connections[symbol]) == 0:
                asyncio.create_task(self.unsubscribe_from_finnhub(symbol))
    
    async def connect_to_finnhub(self):
        """Connect to Finnhub WebSocket API"""
        try:
            finnhub_api_key = settings.FINNHUB_API_KEY
            
            if not finnhub_api_key:
                print(" FINNHUB_API_KEY not found in .env file")
                print("  Get your free API key from: https://finnhub.io/register")
                return
            
            finnhub_url = f"wss://ws.finnhub.io?token={finnhub_api_key}"
            print(f"🔌 Connecting to Finnhub WebSocket...")
            
            self.finnhub_ws = await websockets.connect(finnhub_url)
            self.is_connected = True
            
            print(" Connected to Finnhub WebSocket")
            
            
            asyncio.create_task(self.listen_to_finnhub())
            
        except Exception as e:
            print(f" Failed to connect to Finnhub: {e}")
            self.is_connected = False
    
    async def subscribe_to_finnhub(self, symbol: str):
        """Subscribe to Finnhub WebSocket for a symbol"""
        if not self.finnhub_ws or not self.is_connected:
            print(f"  Cannot subscribe to {symbol} - not connected to Finnhub")
            return
        
        try:
            subscribe_message = json.dumps({
                "type": "subscribe",
                "symbol": symbol.upper()
            })
            await self.finnhub_ws.send(subscribe_message)
            self.subscribed_symbols.add(symbol)
            print(f" Subscribed to Finnhub: {symbol}")
        except Exception as e:
            print(f" Error subscribing to {symbol}: {e}")
    
    async def unsubscribe_from_finnhub(self, symbol: str):
        """Unsubscribe from Finnhub WebSocket for a symbol"""
        if self.finnhub_ws and self.is_connected and symbol in self.subscribed_symbols:
            try:
                unsubscribe_message = json.dumps({
                    "type": "unsubscribe",
                    "symbol": symbol.upper()
                })
                await self.finnhub_ws.send(unsubscribe_message)
                self.subscribed_symbols.remove(symbol)
                print(f" Unsubscribed from Finnhub: {symbol}")
            except Exception as e:
                print(f" Error unsubscribing from {symbol}: {e}")
    
    async def listen_to_finnhub(self):
        """Listen for messages from Finnhub WebSocket"""
        try:
            async for message in self.finnhub_ws:
                data = json.loads(message)
                
                
                if data.get("type") == "trade":
                    trades = data.get("data", [])
                    if trades:
                        print(f"📊 Received {len(trades)} trades from Finnhub")
                        await self.process_finnhub_data(trades)
                    
                elif data.get("type") == "ping":
                    
                    await self.finnhub_ws.send(json.dumps({"type": "pong"}))
                    print(" Pong sent to Finnhub")
                    
        except websockets.exceptions.ConnectionClosed:
            print(" Finnhub WebSocket connection closed")
            self.is_connected = False
            self.finnhub_ws = None
            
            await asyncio.sleep(5)
            await self.connect_to_finnhub()
        except Exception as e:
            print(f" Error listening to Finnhub: {e}")
            self.is_connected = False
    
    async def process_finnhub_data(self, trades: List[dict]):
        """
        Process trade data from Finnhub
        
        Finnhub trade format:
        {
            "s": "AAPL",         # symbol
            "p": 178.5,          # last price
            "t": 1234567890000,  # timestamp (milliseconds)
            "v": 100,            # volume
            "c": ["12", "37"]    # trade conditions
        }
        """
        for trade in trades:
            symbol = trade.get("s")
            price = trade.get("p")
            timestamp = trade.get("t")  
            volume = trade.get("v")
            
            if not symbol or not price:
                continue
            
            
            dt = datetime.fromtimestamp(timestamp / 1000) if timestamp else datetime.utcnow()
            
            
            change = 0.0
            change_percent = 0.0
            
            if symbol in self.latest_prices:
                prev_price = self.latest_prices[symbol]["price"]
                change = price - prev_price
                change_percent = (change / prev_price) * 100
            
            
            market_data = {
                "symbol": symbol,
                "price": round(price, 2),
                "volume": volume if volume else 0,
                "timestamp": dt.isoformat(),
                "change": round(change, 2),
                "change_percent": round(change_percent, 2),
                "bid": round(price - 0.05, 2),  
                "ask": round(price + 0.05, 2),  
            }
            
            
            self.latest_prices[symbol] = market_data
            
            
            print(f" {symbol}: ${price:.2f} | Change: {change:+.2f} ({change_percent:+.2f}%) | Vol: {volume}")
            
            
            await self.broadcast_to_clients(symbol, market_data)
    
    async def broadcast_to_clients(self, symbol: str, data: dict):
        """Broadcast data to all connected clients for a symbol"""
        if symbol not in self.active_connections:
            return
        
        disconnected = []
        
        for connection in self.active_connections[symbol]:
            try:
                await connection.send_json(data)
            except Exception as e:
                
                disconnected.append(connection)
        
        
        for conn in disconnected:
            if conn in self.active_connections[symbol]:
                self.active_connections[symbol].remove(conn)


finnhub_manager = FinnhubWebSocketManager()


async def finnhub_websocket_endpoint(websocket: WebSocket, symbol: str):
    """
    WebSocket endpoint for real-time Finnhub market data
    
    Usage: ws://localhost:8000/market/ws/{symbol}
    Example: ws://localhost:8000/market/ws/AAPL
    
    Note: Market must be open to receive real-time data.
    US Market hours: 9:30 AM - 4:00 PM EST (Monday-Friday)
    """
    await finnhub_manager.connect_client(websocket, symbol)
    
    try:
        while True:
      
            data = await websocket.receive_text()
            
            
            try:
                message = json.loads(data)
                if message.get("action") == "ping":
                    await websocket.send_json({"action": "pong"})
            except:
                pass
                
    except WebSocketDisconnect:
        finnhub_manager.disconnect_client(websocket, symbol)
    except Exception as e:
        print(f" WebSocket error: {e}")
        finnhub_manager.disconnect_client(websocket, symbol)
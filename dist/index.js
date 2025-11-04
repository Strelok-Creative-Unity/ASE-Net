"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NetServerEngine = exports.NetEngine = exports.NetIncomingDataStore = void 0;
exports.AsyncSocketNetClient = AsyncSocketNetClient;
exports.AsyncSocketNetServer = AsyncSocketNetServer;
const events_1 = require("events");
const net = __importStar(require("net"));
const asyncsocket_1 = require("asyncsocket");
// ============================================================================
// Utility Functions
// ============================================================================
function parseJSONMessage(message) {
    try {
        return JSON.parse(message);
    }
    catch {
        return null;
    }
}
// ============================================================================
// NetIncomingDataStore Class
// ============================================================================
class NetIncomingDataStore {
    data;
    waitId;
    isEvent = false;
    as;
    constructor(packageData) {
        this.waitId = packageData.waitId;
        this.data = packageData.data;
    }
    accept(as) {
        this.as = as;
        return this;
    }
    async send(data) {
        return this.as.send({
            ...data,
            waitId: typeof data.waitId === 'string' ? data.waitId : this.waitId,
        });
    }
    sendNoReply(data) {
        this.as.sendNoReply({
            ...data,
            waitId: typeof data.waitId === 'string' ? data.waitId : this.waitId,
        });
    }
}
exports.NetIncomingDataStore = NetIncomingDataStore;
// ============================================================================
// NetEngine Class
// ============================================================================
class NetEngine extends events_1.EventEmitter {
    socket;
    constructor(netOptions) {
        super();
        this.socket = this.createSocket(netOptions);
        this.listen();
    }
    send(data) {
        this.socket.write(JSON.stringify(data) + '\n');
    }
    // ========================================================================
    // Private Methods
    // ========================================================================
    createSocket(netOptions) {
        if (netOptions instanceof net.Socket) {
            return netOptions;
        }
        if (netOptions.address === null) {
            throw new Error('Net address cannot be null for NetEngine.');
        }
        return net.createConnection({
            port: netOptions.port,
            host: netOptions.address,
            ...netOptions.options,
        });
    }
    listen() {
        let buffer = '';
        this.socket.on('data', (data) => {
            buffer += data.toString();
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // Keep incomplete line in buffer
            for (const line of lines) {
                if (line.trim()) {
                    const parsedData = parseJSONMessage(line);
                    if (parsedData === null)
                        continue;
                    const incomingPackage = parsedData;
                    this.emit('message', new NetIncomingDataStore(incomingPackage));
                }
            }
        });
    }
}
exports.NetEngine = NetEngine;
// ============================================================================
// NetServerEngine Class
// ============================================================================
class NetServerEngine extends events_1.EventEmitter {
    server;
    constructor(serverOptions) {
        super();
        this.server = net.createServer(serverOptions);
        this.listen();
    }
    // ========================================================================
    // Private Methods
    // ========================================================================
    listen() {
        this.server.on('connection', (socket) => {
            this.handleConnection(socket);
        });
    }
    handleConnection(socket) {
        const engine = new NetEngine(socket);
        const asyncSocket = new asyncsocket_1.AsyncSocket(engine);
        this.emit('connection', asyncSocket);
    }
}
exports.NetServerEngine = NetServerEngine;
// ============================================================================
// Factory Functions
// ============================================================================
function AsyncSocketNetClient(socket) {
    return new Promise((resolve, reject) => {
        socket.on('connect', () => {
            const engine = new NetEngine(socket);
            const asyncSocket = new asyncsocket_1.AsyncSocket(engine);
            resolve(asyncSocket);
        });
    });
}
function AsyncSocketNetServer(serverOptions, listenOptions) {
    const engine = new NetServerEngine(serverOptions);
    if (listenOptions)
        engine.server.listen(listenOptions);
    return new asyncsocket_1.AsyncSocketServer(engine);
}

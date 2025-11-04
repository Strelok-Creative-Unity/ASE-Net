import { EventEmitter } from 'events';
import * as net from 'net';
import { AsyncSocket, AsyncSocketPackageRestData, AsyncSocketServer, Engine, IncomingDataPackage, ServerEngine } from 'asyncsocket';

// ============================================================================
// Types & Interfaces
// ============================================================================

type NetEngineOptions = { address: string; port: number; options?: net.TcpNetConnectOpts } | net.Socket;

// ============================================================================
// Utility Functions
// ============================================================================

function parseJSONMessage(message: string): any | null {
    try {
        return JSON.parse(message);
    } catch {
        return null;
    }
}

// ============================================================================
// NetIncomingDataStore Class
// ============================================================================

export class NetIncomingDataStore<d = any> implements IncomingDataPackage<d> {
    readonly data: d;
    readonly waitId?: string;
    readonly isEvent = false;
    as!: AsyncSocket;

    constructor(packageData: IncomingDataPackage) {
        this.waitId = packageData.waitId;
        this.data = packageData.data;
    }

    accept(as: AsyncSocket): this {
        this.as = as;
        return this;
    }

    async send<d = any>(
        data: AsyncSocketPackageRestData & {
            [key: string]: any;
        },
    ): Promise<IncomingDataPackage<d>> {
        return this.as.send({
            ...data,
            waitId: typeof data.waitId === 'string' ? data.waitId : this.waitId!,
        });
    }

    sendNoReply(
        data: AsyncSocketPackageRestData & {
            [key: string]: any;
        },
    ): void {
        this.as.sendNoReply({
            ...data,
            waitId: typeof data.waitId === 'string' ? data.waitId : this.waitId!,
        });
    }
}

// ============================================================================
// NetEngine Class
// ============================================================================

export class NetEngine extends EventEmitter implements Engine {
    readonly socket: net.Socket;

    constructor(netOptions: NetEngineOptions) {
        super();
        this.socket = this.createSocket(netOptions);
        this.listen();
    }

    send(data: { [key: string]: any }): void {
        this.socket.write(JSON.stringify(data) + '\n');
    }

    // ========================================================================
    // Private Methods
    // ========================================================================

    private createSocket(netOptions: NetEngineOptions): net.Socket {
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

    private listen(): void {
        let buffer = '';

        this.socket.on('data', (data: Buffer) => {
            buffer += data.toString();
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // Keep incomplete line in buffer

            for (const line of lines) {
                if (line.trim()) {
                    const parsedData = parseJSONMessage(line);
                    if (parsedData === null) continue;

                    const incomingPackage = parsedData as unknown as IncomingDataPackage;
                    this.emit('message', new NetIncomingDataStore(incomingPackage));
                }
            }
        });
    }
}

// ============================================================================
// NetServerEngine Class
// ============================================================================

export class NetServerEngine extends EventEmitter implements ServerEngine {
    readonly server: net.Server;

    constructor(serverOptions?: net.ServerOpts) {
        super();
        this.server = net.createServer(serverOptions);
        this.listen();
    }

    // ========================================================================
    // Private Methods
    // ========================================================================

    private listen(): void {
        this.server.on('connection', (socket: net.Socket) => {
            this.handleConnection(socket);
        });
    }

    private handleConnection(socket: net.Socket): void {
        const engine = new NetEngine(socket);
        const asyncSocket = new AsyncSocket(engine);
        this.emit('connection', asyncSocket);
    }
}

// ============================================================================
// Factory Functions
// ============================================================================

export function AsyncSocketNetClient(socket: net.Socket): Promise<AsyncSocket<NetEngine>> {
    return new Promise((resolve, reject) => {
        socket.on('connect', () => {
            const engine = new NetEngine(socket);
            const asyncSocket = new AsyncSocket<NetEngine>(engine);
            resolve(asyncSocket);
        });
    });
}

export function AsyncSocketNetServer(
    serverOptions?: net.ServerOpts,
    listenOptions?: net.ListenOptions,
): AsyncSocketServer<NetServerEngine, AsyncSocket<NetEngine>> {
    const engine = new NetServerEngine(serverOptions);
    if (listenOptions) engine.server.listen(listenOptions);
    return new AsyncSocketServer<NetServerEngine, AsyncSocket<NetEngine>>(engine);
}

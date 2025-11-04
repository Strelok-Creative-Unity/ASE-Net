import { EventEmitter } from 'events';
import * as net from 'net';
import { AsyncSocket, AsyncSocketPackageRestData, AsyncSocketServer, Engine, IncomingDataPackage, ServerEngine } from 'asyncsocket';
type NetEngineOptions = {
    address: string;
    port: number;
    options?: net.TcpNetConnectOpts;
} | net.Socket;
export declare class NetIncomingDataStore<d = any> implements IncomingDataPackage<d> {
    readonly data: d;
    readonly waitId?: string;
    readonly isEvent = false;
    as: AsyncSocket;
    constructor(packageData: IncomingDataPackage);
    accept(as: AsyncSocket): this;
    send<d = any>(data: AsyncSocketPackageRestData & {
        [key: string]: any;
    }): Promise<IncomingDataPackage<d>>;
    sendNoReply(data: AsyncSocketPackageRestData & {
        [key: string]: any;
    }): void;
}
export declare class NetEngine extends EventEmitter implements Engine {
    readonly socket: net.Socket;
    constructor(netOptions: NetEngineOptions);
    send(data: {
        [key: string]: any;
    }): void;
    private createSocket;
    private listen;
}
export declare class NetServerEngine extends EventEmitter implements ServerEngine {
    readonly server: net.Server;
    constructor(serverOptions?: net.ServerOpts);
    private listen;
    private handleConnection;
}
export declare function AsyncSocketNetClient(socket: net.Socket): Promise<AsyncSocket<NetEngine>>;
export declare function AsyncSocketNetServer(serverOptions?: net.ServerOpts, listenOptions?: net.ListenOptions): AsyncSocketServer<NetServerEngine, AsyncSocket<NetEngine>>;
export {};

import { Injectable } from '@angular/core';
import { TokenService } from './token.service';
import { environment } from '../../environments/environment';
import SockJS from 'sockjs-client';
import { Client, IMessage, Stomp } from '@stomp/stompjs';
import { BehaviorSubject, Observable } from 'rxjs';
import { MessageDTO } from '../interfaces/Message';

@Injectable({
  providedIn: 'root'
})
export class StompService {

  websocketUrl:string=environment.websocketUrl;

  private connected$ = new BehaviorSubject<boolean>(false);
  
  private client!: Client;

  private message$ = new BehaviorSubject<IMessage | null>(null);

  constructor(private tokenService:TokenService) { 

  }

  // connect():void{
  //   const accessToken = this.tokenService.getAccessToken();
  //   const socket = new SockJS(`${this.websocketUrl}`);
  //   this.stompClient = Stomp.over(socket);
  //   this.stompClient.connect({}, (frame:any) =>{
  //     console.log('Connected: ' + frame);
  //   },
  //   (error:any) =>{
  //     console.log('STOMP error: ' + error);
  //   });

  // }

  connect(): Promise<void> {
    return new Promise(
      (resolve, reject) => {
        this.client = new Client({
          webSocketFactory: () => new SockJS(this.websocketUrl) as any,
          reconnectDelay: 5000,
          connectHeaders: {
          // 'Authorization': `Bearer ${token}`, // only useful if your STOMP server reads CONNECT headers
          },
          onConnect: (frame) => {
            this.connected$.next(true);
            resolve();
          },
          onStompError: (frame) => {
            console.error('Broker reported error: ' + frame.headers['message']);
            console.error('Details: ' + frame.body);
            reject(new Error(frame.body || 'STOMP error'));
          },
          onWebSocketError: (evt) => {
            console.error('WebSocket error', evt);
            // do not reject here — it may auto-reconnect
          }
        });
        this.client.activate();
      });
  }

  disconnect(): void {
    if (this.client && this.client.active) {
      console.log('Disconnecting STOMP client');
      this.client.deactivate();
      this.connected$.next(false);
    }
  }

  isConnected(): Observable<boolean> {
    return this.connected$.asObservable();
  }


  // Subscribe to a topic, push incoming message into message$ BehaviorSubject
  subscribeToTopic(destination: string, getMessage:any): void {
    if (!this.client || !this.client.active) {
      console.warn('Client not active yet. Call connect() first.');
    }
    this.client.subscribe(destination, getMessage);
  }

   // Expose a stream of parsed messages (assuming JSON payload)
  onMessage(): Observable<any> {
    return new Observable((observer) => {
      const sub = this.message$.subscribe((msg) => {
        if (msg) {
          try {
            observer.next(JSON.parse(msg.body)._body);
          } catch {
            console.log("Message is not JSON, sending raw body");
            observer.next(msg.body);
          }
        }
      });
      return () => sub.unsubscribe();
    });
  }

  // Send an object to an application destination, e.g. /app/someEndpoint
  send(destination: string, body: any, headers: Record<string, string> = {}) {
    if (!this.client || !this.client.active) {
      console.warn('Not connected — message not sent');
      return;
    }
    this.client.publish({
      destination,
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers,
    });
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
  

}

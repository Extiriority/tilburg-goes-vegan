import nodemailer from 'nodemailer';
import { connect } from 'cloudflare:sockets';
import { Duplex } from 'node:stream';
import type { Socket } from 'node:net';
import type { SMTPTransportOptions } from 'nodemailer/lib/smtp-transport';

export function smtpTransport(user: string, pass: string) {
  const host = 'smtp.eu.mailgun.org';
  const options: SMTPTransportOptions = {
    host, port:465, secure:true, auth:{user,pass}, connectionTimeout:8000, greetingTimeout:8000, socketTimeout:10000,
    disableFileAccess:true, disableUrlAccess:true,
    getSocket(_options, callback) {
      const socket=connect({hostname:host,port:465},{secureTransport:'on',allowHalfOpen:false});
      const timer=setTimeout(()=>void socket.close().catch(()=>{}),20000);
      void socket.closed.then(()=>clearTimeout(timer),()=>clearTimeout(timer));
      void socket.opened.then(()=>{
        const stream=Duplex.fromWeb({readable:socket.readable,writable:socket.writable} as Parameters<typeof Duplex.fromWeb>[0]);
        callback(null,{connection:Object.assign(stream,{setTimeout:()=>stream}) as unknown as Socket,secured:true});
      },()=>callback(Object.assign(new Error('SMTP connection failed'),{code:'WORKER_SOCKET'})));
    },
  };
  return nodemailer.createTransport(options);
}

import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  clusterApiUrl,
  sendAndConfirmTransaction,
} from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { createUpdateFieldInstruction } from '@solana/spl-token-metadata';
import * as fs from 'fs';

async function atualizarParaNeodyx() {
  const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');

  // Carrega sua carteira (Update Authority)
  const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync('wallet.json', 'utf-8')));
  const payer = Keypair.fromSecretKey(secretKey);

  // Cole o Mint Address do seu token atual abaixo:
  const mint = new PublicKey('7hQ7ruMbhGNBG8JQgfjPfjLU1Pq76VoK1mPbPWy2uYcr');

  const transaction = new Transaction().add(
    createUpdateFieldInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      updateAuthority: payer.publicKey,
      field: 'name',
      value: 'Neodyx',
    }),
    createUpdateFieldInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      updateAuthority: payer.publicKey,
      field: 'symbol',
      value: 'NDYX',
    }),
    createUpdateFieldInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      updateAuthority: payer.publicKey,
      field: 'projeto',
      value: 'Neodyx (Nd 60) Universal Token',
    })
  );

  console.log('Atualizando o token para Neodyx (NDYX) na Solana...');
  const sig = await sendAndConfirmTransaction(connection, transaction, [payer]);

  console.log('\n=== TOKEN ATUALIZADO COM SUCESSO! ===');
  console.log('Novo Nome: Neodyx');
  console.log('Nova Sigla: NDYX');
  console.log('Assinatura da transação:', sig);
  console.log('Ver no Explorador:', `https://solana.com{mint.toBase58()}?cluster=devnet`);
}

atualizarParaNeodyx().catch(console.error);

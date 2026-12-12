import {
  Connection,
  Keypair,
  SystemProgram,
  Transaction,
  clusterApiUrl,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  createInitializeMintInstruction,
  createInitializeMetadataPointerInstruction,
  getMintLen,
  TYPE_SIZE,
  LENGTH_SIZE,
  getOrCreateAssociatedTokenAccount,
  mintTo,
} from '@solana/spl-token';
import {
  createInitializeInstruction,
  pack,
  TokenMetadata,
} from '@solana/spl-token-metadata';
import * as fs from 'fs';

async function criarTokenKryten() {
  // 1. Conectar à rede de testes (Devnet) da Solana
  const connection = new Connection(clusterApiUrl('devnet'), 'confirmed');

  // 2. Carregar ou gerar uma carteira local (wallet.json)
  let payer: Keypair;
  if (fs.existsSync('wallet.json')) {
    const secretKey = Uint8Array.from(JSON.parse(fs.readFileSync('wallet.json', 'utf-8')));
    payer = Keypair.fromSecretKey(secretKey);
    console.log('Carteira carregada:', payer.publicKey.toBase58());
  } else {
    payer = Keypair.generate();
    fs.writeFileSync('wallet.json', JSON.stringify(Array.from(payer.secretKey)));
    console.log('Nova carteira criada e salva em wallet.json:', payer.publicKey.toBase58());
  }

  // 3. Verificar saldo e pedir SOL gratuito na Devnet se necessário
  const saldo = await connection.getBalance(payer.publicKey);
  if (saldo < 0.05 * LAMPORTS_PER_SOL) {
    console.log('Solicitando SOL gratuito de teste (Airdrop na Devnet)...');
    const airdropSig = await connection.requestAirdrop(payer.publicKey, 1 * LAMPORTS_PER_SOL);
    await connection.confirmTransaction(airdropSig, 'confirmed');
    console.log('1 SOL de teste recebido com sucesso!');
  }

  // 4. Configurar os dados do token Kryten (KRTN)
  const mintKeypair = Keypair.generate();
  const mint = mintKeypair.publicKey;
  const decimals = 9; // Padrão da rede Solana
  const quantidadeInicial = 1_000_000; // 1 milhão de KRTN

  const metadata: TokenMetadata = {
    mint: mint,
    name: 'Kryten',
    symbol: 'KRTN',
    uri: 'https://raw.githubusercontent.com/Mauro-Huhnke/ProjetoToken/refs/heads/main/metadata.json',
    additionalMetadata: [['projeto', 'Kryten Universal Token']],
  };

  // 5. Calcular espaço e custo de aluguel (Rent) para o Token-2022 + Metadados
  const mintLen = getMintLen([ExtensionType.MetadataPointer]);
  const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);

  // 6. Montar a transação de criação do token
  const transaction = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey,
      newAccountPubkey: mint,
      space: mintLen,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
    createInitializeMetadataPointerInstruction(
      mint,
      payer.publicKey,
      mint,
      TOKEN_2022_PROGRAM_ID
    ),
    createInitializeMintInstruction(
      mint,
      decimals,
      payer.publicKey,
      null,
      TOKEN_2022_PROGRAM_ID
    ),
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      mint: mint,
      metadata: mint,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadata.uri,
      mintAuthority: payer.publicKey,
      updateAuthority: payer.publicKey,
    })
  );

  console.log('Registrando o token Kryten (KRTN) na blockchain Solana...');
  await sendAndConfirmTransaction(connection, transaction, [payer, mintKeypair]);

  // 7. Criar sua conta de saldo e emitir 1.000.000 de KRTN
  const tokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    payer,
    mint,
    payer.publicKey,
    false,
    'confirmed',
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  await mintTo(
    connection,
    payer,
    mint,
    tokenAccount.address,
    payer,
    BigInt(quantidadeInicial) * BigInt(10 ** decimals),
    [],
    undefined,
    TOKEN_2022_PROGRAM_ID
  );

  console.log('\n=== TOKEN CRIADO COM SUCESSO! ===');
  console.log('Nome:', metadata.name);
  console.log('Sigla:', metadata.symbol);
  console.log('Endereço do Token (Mint Address):', mint.toBase58());
  console.log('Sua Conta de Saldo (ATA):', tokenAccount.address.toBase58());
  console.log('Ver no Explorador:', `https://solana.com{mint.toBase58()}?cluster=devnet`);
}

criarTokenKryten().catch(console.error);

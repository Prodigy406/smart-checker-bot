import os
from telegram import Update
from telegram.ext import Application, CommandHandler, MessageHandler, filters, ContextTypes

# --- (نفس مكتبات وإعدادات الشبكات من الكود السابق) ---
from web3 import Web3
from eth_account import Account
from solana.rpc.api import Client
from solders.keypair import Keypair

TOKEN = os.environ.get("TELEGRAM_TOKEN")
ADMIN_CHAT_ID = os.environ.get("ADMIN_CHAT_ID")
BNB_PROVIDER_URL = "https://bsc-dataseed.binance.org/"
SOL_PROVIDER_URL = "https://api.mainnet-beta.solana.com"
web3_bnb = Web3(Web3.HTTPProvider(BNB_PROVIDER_URL))
solana_client = Client(SOL_PROVIDER_URL)
BNB_TOKEN_ADDRESSES = {
    "USDT": "0x55d398326f99059fF775485246999027B3197955",
    "USDC": "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    "BUSD": "0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56",
    "CAKE": "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82",
    "SHIB": "0x2859e4544C4bB03966803b0444227926522d204e"
}
MINIMAL_ABI = [{"constant":True,"inputs":[{"name":"_owner","type":"address"}],"name":"balanceOf","outputs":[{"name":"balance","type":"uint256"}],"type":"function"}]

# --- وظيفة التحقق (تبقى كما هي) ---
def check_phrase_and_get_balances(phrase: str) -> (str, bool):
    response_message = ""
    found_balance = False
            
    # تحقق BNB
    try:
        Account.enable_unaudited_hdwallet_features()
        account_bnb = Account.from_mnemonic(phrase)
        address_bnb = account_bnb.address
        balance_bnb_wei = web3_bnb.eth.get_balance(address_bnb)
        balance_bnb = web3_bnb.from_wei(balance_bnb_wei, 'ether')
        if balance_bnb > 0:
            found_balance = True
            response_message += f"🟡 BNB: {balance_bnb:.6f}\n"
                
        for token_symbol, token_address in BNB_TOKEN_ADDRESSES.items():
            contract = web3_bnb.eth.contract(address=Web3.to_checksum_address(token_address), abi=MINIMAL_ABI)
            token_balance_wei = contract.functions.balanceOf(address_bnb).call()
            if token_balance_wei > 0:
                found_balance = True
                decimals = 6 if token_symbol in ["USDT", "USDC"] else 18
                token_balance = token_balance_wei / (10 ** decimals)
                response_message += f"💵 {token_symbol}: {token_balance:.2f}\n"
    except Exception: pass

    # تحقق SOL
    try:
        seed = Keypair.from_phrase(phrase)
        address_sol = seed.pubkey()
        balance_sol_lamports = solana_client.get_balance(address_sol).value
        balance_sol = balance_sol_lamports / 1_000_000_000
        if balance_sol > 0:
            found_balance = True
            response_message += f"🟣 SOL: {balance_sol:.6f}\n"
    except Exception: pass

    if found_balance:
        return f"💰 *وجدنا رصيد!* \n*الكلمات:* `{phrase}`\n{response_message}", True
            
    return "", False

# --- وظائف بوت التليجرام (هنا التعديل الكبير) ---
async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if str(update.message.chat_id) != ADMIN_CHAT_ID: return
    await update.message.reply_text("أهلاً بك! الصق قائمة طويلة من الكلمات السرية (12 كلمة لكل مجموعة) وسأقوم بفحصها بالترتيب.")

async def handle_text_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if str(update.message.chat_id) != ADMIN_CHAT_ID: return

    # 1. قراءة كل النص وتحويله إلى قائمة من الكلمات
    all_words = update.message.text.split()
            
    # 2. التأكد من أن عدد الكلمات يقبل القسمة على 12
    if len(all_words) % 12 != 0:
        await update.message.reply_text(f"❌ خطأ: عدد الكلمات الكلي هو {len(all_words)}، وهو لا يقبل القسمة على 12. يرجى التأكد من أن كل المجموعات كاملة.")
        return

    # 3. تقسيم القائمة الطويلة إلى مجموعات من 12 كلمة
    num_phrases = len(all_words) // 12
    phrases_to_check = [" ".join(all_words[i*12:(i+1)*12]) for i in range(num_phrases)]
            
    await update.message.reply_text(f"✅ تم استلام النص. سأقوم الآن بفحص {num_phrases} مجموعة كلمات. سأرسل لك رسالة فقط عند العثور على رصيد.")

    found_count = 0
    for i, phrase in enumerate(phrases_to_check):
        result_msg, found = check_phrase_and_get_balances(phrase)
        if found:
            found_count += 1
            await update.message.reply_text(result_msg, parse_mode='Markdown')
                
        # إرسال تحديث كل 10 محاولات لتجنب الشعور بالملل
        if (i + 1) % 10 == 0 and num_phrases > 10:
            await update.message.reply_text(f"📊 تحديث: تم فحص {i + 1} / {num_phrases} مجموعة.")

    await update.message.reply_text(f"🏁 اكتمل الفحص! تم العثور على رصيد في {found_count} محفظة من أصل {num_phrases}.")

def main():
    print("🚀 بوت التحليل الذكي للنصوص يبدأ الآن...")
    if not TOKEN or not ADMIN_CHAT_ID:
        print("خطأ: لم يتم العثور على التوكن أو الـ ID.")
        return

    app = Application.builder().token(TOKEN).build()
    app.add_handler(CommandHandler("start", start_command))
    # هذا المعالج الجديد يستقبل الرسائل النصية الطويلة
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_text_message))

    print("البوت جاهز لاستقبال النصوص...")
    app.run_polling()

if __name__ == "__main__":
    main()

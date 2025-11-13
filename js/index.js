import { contractAddress, abi, erc20Abi, daiAddress, usdcAddress, usdtAddress } from "../js/constants.js";

const connectButton = document.getElementById("section-hero__button_connect");
const sendDepositButton = document.getElementById("section-hero__item-button_send-Deposit");
const sendWithdrawButton = document.getElementById("section-hero__item-button_send-Withdraw");

connectButton.onclick = connect;
sendDepositButton.onclick = sendDeposit;
sendWithdrawButton.onclick = sendWithdraw;

var web3 = new Web3(Web3.givenProvider);

async function getAccounts() {
  try {
    return await window.ethereum.request({ method: "eth_requestAccounts" });
  } catch (error) {
    console.log(error);
  }
}

async function getTokenIdsByTrueOwner() {
  if (typeof window.ethereum !== "undefined") {
    var web3 = new Web3(Web3.givenProvider);
    window.contract = await new web3.eth.Contract(abi, contractAddress);
    const tokenIds = await window.contract.methods.getTokenIdsByTrueOwner((await getAccounts())[0]).call();
    return tokenIds;
  }
}

async function getOwner(tokenId) {
  if (typeof window.ethereum !== "undefined") {
    var web3 = new Web3(Web3.givenProvider);
    window.contract = await new web3.eth.Contract(abi, contractAddress);
    const owner = await window.contract.methods.ownerOf(tokenId).call();
    return owner;
  }
}

async function connect() {
  await balanceOf();
  if (typeof window.ethereum !== "undefined") {
    const accounts = getAccounts();
    
    connectButton.innerText = "Connected";
    return accounts[0];
  } else {
    connectButton.innerText = "Please install MetaMask";
  }
}

async function sendDeposit() {
    
    let tokenIndex = document.getElementById("deposit_token_id").value;
  if (tokenIndex === "") {
    alert("Please select a token.");
    return;
  }
  
  // Получаем введённое количество токенов
  let tokenAmount = document.getElementById("input_token_amount").value;
  if (isNaN(tokenAmount) || Number(tokenAmount) <= 0) {
    alert("Please enter a valid token amount.");
    return;
  }
  
  // Преобразуем количество в нужный формат для передачи в контракт
  let token_dai = BigInt(tokenAmount) * BigInt(10 ** 18);
  let token_usdc = BigInt(tokenAmount) * BigInt(10 ** 6); // USDC и USDT имеют 6 десятичных знаков
  let token_usdt = BigInt(tokenAmount) * BigInt(10 ** 6);
  
  let deposit_total = [0, 0, 0]; // Инициализируем массив с депозитами для каждого токена
  let tokenContractAddress = null; // Инициализация переменной для адреса контракта токена

  // В зависимости от выбранного токена, устанавливаем значение
  if (tokenIndex === "0") {
    deposit_total[0] = token_dai;
    tokenContractAddress = daiAddress; // Адрес контракта DAI
  } else if (tokenIndex === "1") {
    deposit_total[1] = token_usdc;
    tokenContractAddress = usdcAddress; // Адрес контракта USDC
  } else if (tokenIndex === "2") {
    deposit_total[2] = token_usdt;
    tokenContractAddress = usdtAddress; // Адрес контракта USDT
  }
  
  // Проверяем, что tokenContractAddress был корректно установлен
  if (!tokenContractAddress) {
    alert("Invalid token selection. Please select a valid token.");
    return;
  }
  
  console.log("Deposit array : " + deposit_total);
  
  // Проверка разрешения (allowance)
  if (typeof window.ethereum !== "undefined") {
    try {
      var web3 = new Web3(Web3.givenProvider);
      const accounts = await getAccounts();
      let fromAddress = accounts[0];
      window.contract = await new web3.eth.Contract(abi, contractAddress);

      // Инициализация контракта токена ERC20
      const tokenContract = new web3.eth.Contract(erc20Abi, tokenContractAddress);

      // Проверка текущего разрешения контракта на управление токенами пользователя
      const allowance = await tokenContract.methods.allowance(fromAddress, contractAddress).call();

      // Если разрешение меньше, чем сумма депозита, отправляем транзакцию approve
      if (BigInt(allowance) < BigInt(tokenAmount)) {
        
        const maxAllowance = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"); // Максимальное значение для approve

        // const approveTx = await tokenContract.methods.approve(contractAddress, tokenAmount).encodeABI();
        const approveTx = await tokenContract.methods.approve(contractAddress, maxAllowance).encodeABI();

        // Запросить approve транзакцию
        await window.ethereum.request({
          method: "eth_sendTransaction",
          params: [
            {
              from: fromAddress,
              to: tokenContractAddress,
              data: approveTx,
            },
          ],
        });

        alert("Approve transaction sent. Please wait for confirmation.");
      }

      // После получения разрешения продолжаем с депозитом
      const transactionParameters = {
        to: contractAddress,
        from: fromAddress,
        value: '0',
        data: window.contract.methods.deposit(deposit_total).encodeABI(),
      };

      // Отправляем транзакцию депозита
      await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [transactionParameters],
      });

      // Очищаем поля после успешной транзакции
      document.getElementById("input_token_amount").value = "";
      document.getElementById("deposit_token_id").value = "";

      // Отображаем сообщение об успешной транзакции
      document.getElementById("section-hero__out-send").innerHTML = "Deposit has been sent successfully!";
    } catch (error) {
      document.getElementById("section-hero__out-send").innerHTML = "ERROR! Deposit can't be sent.";
      console.error(error);
    }
  } else {
    alert('Ethereum provider not detected. Please install MetaMask.');
  }
}

async function sendWithdraw() {
  // Получаем строковое значение DSFLP
  let dsfValue = document.getElementById("output_DSFLP-for-send").value;

  // Проверяем, что значение - это число и больше нуля до преобразования в BigInt
  if (isNaN(dsfValue) || Number(dsfValue) <= 0) {
    alert("Please enter a valid DSFLP value.");
    return;
  }

  // Преобразуем значение DSFLP в BigInt после проверки
  let token_dsf = BigInt(dsfValue) * BigInt(10 ** 18);
  
  // Получаем значение токена из поля select
  let tokenIndex = document.getElementById("withdraw_token_id").value;
  if (tokenIndex === "") {
    alert("Please select a token.");
    return;
  }

  let deposit_total = [0,0,0];
  let withdrawType = 1;
 
  console.log("token_DSFLP   : " + token_dsf );
  console.log("deposit_total : " + deposit_total);
  console.log("withdrawType  : " + withdrawType);
  console.log("tokenIndex    : " + tokenIndex);
  
  /*console.log("deposit_total : " + ["0x","0x","0x"]);*/
  if (typeof window.ethereum !== "undefined") {
    try {    
        var web3 = new Web3(Web3.givenProvider);
        const accounts = await getAccounts();
        let fromAddress = accounts[0];

        // Инициализация контракта DSFLP
    //   const tokenContract = new web3.eth.Contract(erc20Abi, contractAddress); // contractAddress должен быть DSFLP контрактом

    //   // Проверка текущего разрешения контракта на управление DSFLP токенами пользователя
    //   const allowance = await tokenContract.methods.allowance(fromAddress, contractAddress).call();

    //   // Если разрешение меньше, чем сумма для вывода, отправляем транзакцию approve
    //   if (BigInt(allowance) < token_dsf) {
    //     const maxAllowance = BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"); // Максимальное значение для approve

    //     const approveTx = await tokenContract.methods.approve(contractAddress, maxAllowance).encodeABI();

    //     // Запросить approve транзакцию
    //     await window.ethereum.request({
    //       method: "eth_sendTransaction",
    //       params: [
    //         {
    //           from: fromAddress,
    //           to: contractAddress,
    //           data: approveTx,
    //         },
    //       ],
    //     });

    //     alert("Approve transaction sent. Please wait for confirmation.");
    //   }
      
        window.contract = await new web3.eth.Contract(abi, contractAddress);
        fromAddress = (await getAccounts())[0];
        console.log("fromAddress : " + fromAddress);
        console.log("W-test      : " + window.contract);
        
        const transactionParameters = {
          to: contractAddress,
          from: fromAddress,
          value: '0',
          data: window.contract.methods.withdraw(token_dsf,deposit_total,withdrawType,tokenIndex).encodeABI(),
        };
        console.log(transactionParameters);
    
      await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [transactionParameters],
      });
      recipientAddressInput.value = "";
      tokenIdInput.value = "";
      sendOutput.innerHTML = "Deposit has sent";
    } catch (error) {
      sendOutput.innerHTML = "ERROR! Deposit can't be sent";
    }
    
    // Очищаем поля после успешной транзакции
      document.getElementById("output_DSFLP-for-send").value = "";
      document.getElementById("withdraw_token_id").value = "";
  }
}


async function sendWithdraw2() {
    
  let token_dai = document.getElementById("output_DAI-for-send").value*1000000000000000000;
  let token_usdc = document.getElementById("output_USDC-for-send").value*1000000;
  let token_usdt = document.getElementById("output_USDT-for-send").value*1000000;
  let deposit_total = [token_dai,token_usdc,token_usdt];
  
  let token_usdt2 = Number(document.getElementById("output_USDT-for-send").value)*1000000;
  let token_usdc2 = Number(document.getElementById("output_USDC-for-send").value)*1000000;
  let token_dai2 = Number(document.getElementById("output_DAI-for-send").value)*1000000000000000000;
  
  var deposit_sum = (token_dai2+token_usdc2+token_usdt2);
  
  var tokenIndex = 0;
  var withdrawType = 0;
  /*deposit_sum += token_dai;
  deposit_sum += token_usdc;
  deposit_sum += token_usdt;
  */
  /*let deposit_total = [0,0,1];*/
  console.log("token_usdt    : " + token_usdt);
  console.log("token_usdc    : " + token_usdc);
  console.log("token_dai     : " + token_dai);
  console.log("deposit_total : " + deposit_total);
  console.log("deposit_sum   : " + deposit_sum);
  console.log("tokenIndex    : " + tokenIndex + " withdrawType : " + withdrawType);
  /*console.log("deposit_total : " + ["0x","0x","0x"]);*/
  if (typeof window.ethereum !== "undefined") {
    var web3 = new Web3(Web3.givenProvider);
    window.contract = await new web3.eth.Contract(abi, contractAddress);
    const fromAddress = (await getAccounts())[0];
    console.log("fromAddress : " + fromAddress);
    console.log("W-test      : " + window.contract);
    const transactionParameters = {
      to: contractAddress,
      from: fromAddress,
      value: '0',
      data: window.contract.methods.withdraw(deposit_sum,deposit_total,tokenIndex,withdrawType)
      /*data: window.contract.methods.deposit(["0x","0x","0x"])*/
        .encodeABI(),
    };
    console.log(transactionParameters);
    try {
      await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [transactionParameters],
      });
      recipientAddressInput.value = "";
      tokenIdInput.value = "";
      sendOutput.innerHTML = "Deposit has sent";
    } catch (error) {
      sendOutput.innerHTML = "ERROR! Deposit can't be sent";
    }
  }
}


async function send() {
  let recipientAddressInput = document.getElementById("section-hero__item-input_address");
  let tokenIdInput = document.getElementById("section-hero__item-input_id-nft-for-send");
  let sendOutput = document.getElementById("section-hero__out-send");
  if (typeof window.ethereum !== "undefined") {
    var web3 = new Web3(Web3.givenProvider);
    window.contract = await new web3.eth.Contract(abi, contractAddress);
    const fromAddress = (await getAccounts())[0];
    const transactionParameters = {
      to: contractAddress,
      from: fromAddress,
      value: '0',
      data: window.contract.methods.safeTransferFrom(
        fromAddress, 
        recipientAddressInput.value,
        tokenIdInput.value)
        .encodeABI(),
    };
    try {
      await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [transactionParameters],
      });
      recipientAddressInput.value = "";
      tokenIdInput.value = "";
      sendOutput.innerHTML = "NFT has sent";
    } catch (error) {
      sendOutput.innerHTML = "ERROR! NFT can't be sent";
    }
  }
}

async function balanceOf() {
  // Получаем div для вывода баланса
  const balanceOutputDiv = document.getElementById("balanceOutput");
  
  // Обновляем элементы HTML
  const balanceDAIElement = document.getElementById("daiBalance");
  const balanceUSDCElement = document.getElementById("usdcBalance");
  const balanceUSDTElement = document.getElementById("usdtBalance");
  const balanceLPElement = document.getElementById("lpBalance");

  // Ensure MetaMask or a similar Ethereum provider is installed and active
  if (typeof window.ethereum !== 'undefined') {
    try {
      // Explicitly set the provider for Web3.js
      const web3 = new Web3(window.ethereum);
      
      // Get the Ethereum address from the input field
      let addressToCheck = (await getAccounts())[0];
      
      // Initialize the contract
      window.contract = await new web3.eth.Contract(abi, contractAddress);
      const balanceLP = await window.contract.methods.balanceOf(addressToCheck).call();
      const formattedBalanceLP = Number(balanceLP) / 10 ** 18;  // LP tokens typically have 18 decimals

      const tokenContractDAI = new web3.eth.Contract(erc20Abi, daiAddress);
      const balanceDAI = await tokenContractDAI.methods.balanceOf(addressToCheck).call();
      const formattedBalanceDAI = Number(balanceDAI) / 10 ** 18;  // Convert to floating-point

      const tokenContractUSDC = new web3.eth.Contract(erc20Abi, usdcAddress);
      const balanceUSDC = await tokenContractUSDC.methods.balanceOf(addressToCheck).call();
      const formattedBalanceUSDC = Number(balanceUSDC) / 10 ** 6;  // USDC typically has 6 decimals


      const tokenContractUSDT = new web3.eth.Contract(erc20Abi, usdtAddress);
      const balanceUSDT = await tokenContractUSDT.methods.balanceOf(addressToCheck).call();
      const formattedBalanceUSDT = Number(balanceUSDT) / 10 ** 6;  // USDT typically has 6 decimals
  
  
      console.log("DAI Balance:", formattedBalanceDAI.toString());
      console.log("USDC Balance:", formattedBalanceUSDC.toString());
      console.log("USDT Balance:", formattedBalanceUSDT.toString());
      console.log("LP Balance:", balanceLP.toString());
      
      // Выводим баланс в div 
      balanceOutputDiv.innerHTML =  "Address :" + addressToCheck;
    
      // Update HTML elements with balances
      balanceDAIElement.innerHTML = "DAI     : " + formattedBalanceDAI.toString();
      balanceUSDCElement.innerHTML = "USDC    : " + formattedBalanceUSDC.toString();
      balanceUSDTElement.innerHTML = "USDT    : " + formattedBalanceUSDT.toString();
      balanceLPElement.innerHTML =  "DSF LP  : " + formattedBalanceLP.toString();
  
        
    } catch (error) {
      console.error("Error fetching balance:", error);

      // Если произошла ошибка, выводим сообщение об ошибке в div
      balanceOutputDiv.innerHTML = "Error fetching balance: " + error.message;
    }
  } else {
    console.error('Ethereum provider not detected. Please install MetaMask or another Ethereum provider extension.');

    // Если провайдер Ethereum не обнаружен, выводим сообщение в div
    balanceOutputDiv.innerHTML = 'Ethereum provider not detected. Please install MetaMask or another Ethereum provider extension.';
  }
}


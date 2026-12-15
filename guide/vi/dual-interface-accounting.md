# Kế toán USDC Dual-Interface trên Arc

*Trạng thái tính đến 15/12/2026. Tài nguyên giáo dục độc lập, không phải tài liệu chính thức của Circle hay Arc. Arc mainnet đã live (chain ID `5042`); testnet vẫn chạy cho việc phát triển (chain ID `5042002`). Bản tiếng Anh: [`../dual-interface-accounting.md`](../dual-interface-accounting.md).*

## Vấn đề

USDC trên Arc là **một số dư với hai interface**. Hầu hết lỗi kế toán trên Arc đến từ ba sai lầm: coi hai interface là hai tài sản khác nhau, scale sai số thập phân, hoặc index cả hai luồng sự kiện Transfer cho cùng một giao dịch.

Không lỗi nào trong số này báo exception. Số dư hiển thị lớn gấp 10^12 lần, tiền nạp bị ghi nhận hai lần, allowance trông như hạn mức chi tiêu trong khi thực tế không phải. Chương này trình bày mô hình một cách chính xác, gọi tên các failure mode, và kết thúc bằng checklist. Mọi quy tắc ở đây đều được mã hóa thành test trong [dual-interface checker](../../packages/dual-interface-checker/) và chạy end-to-end trong [Lab 01](../../labs/01-usdc-payment-gateway/).

## Cơ chế

Arc dùng USDC làm native gas token. Không cần mua một token biến động riêng trước khi giao dịch ([Arc Docs](https://docs.arc.io/arc-chain)). Để tương thích với tooling ERC-20 sẵn có, cùng một số dư USDC được expose qua hai interface:

| | Native interface | ERC-20 interface |
|---|---|---|
| Số thập phân | 18 | 6 |
| Dùng cho | Gas accounting, native send, `msg.value`, `eth_getBalance` | Transfer, approval, allowance, `balanceOf` |
| Địa chỉ | — (cấp protocol) | `0x3600000000000000000000000000000000000000` |

View ERC-20 là số dư native cắt bỏ 12 chữ số thập phân cuối. 1.5 USDC là `1500000000000000000` theo đơn vị native và `1500000` theo đơn vị ERC-20. Cùng một khoản tiền, hai cây thước ([Stablecoin native model](https://docs.arc.io/arc/concepts/stablecoin-native-model)).

Hai hệ quả trực tiếp:

**Dust tồn tại.** Số tiền dưới 1e-6 USDC — dưới một đơn vị ERC-20 — tồn tại trong số dư native và tiêu được làm gas, nhưng `balanceOf()` cắt thành 0 và ERC-20 `transfer()` không chuyển được. Một ví có thể hiển thị 0.000000 USDC trong khi tài khoản vẫn trả được một khoản phí nhỏ. Logic đối soát coi `balanceOf` là sự thật tuyệt đối sớm muộn sẽ lệch với thực tế ở mức dust.

**Allowance không giới hạn chi tiêu.** ERC-20 allowance chỉ giới hạn đường `transferFrom`. Cùng số dư đó vẫn có thể rời tài khoản dưới dạng native value (`msg.value`), nằm ngoài mọi allowance. Giao diện approval trình bày allowance như hạn mức chi tiêu tổng là sai trên Arc — khác với Ethereum, nơi gas token và ERC-20 là hai tài sản khác nhau ([Wallet integration](https://docs.arc.io/integrate/wallets)).

## Sự kiện Transfer: chỉ đếm một luồng

Mọi lần gửi USDC, transfer ERC-20, mint và burn đều phát ra một native Transfer log (18 thập phân) từ system emitter `0xfffffffffffffffffffffffffffffffffffffffe`. Transfer ERC-20 phát thêm một Transfer log 6 thập phân từ contract USDC. Một khoản thanh toán, hai log. Ngoại lệ là khấu trừ gas: không phát ra event nào ([Stablecoin native model](https://docs.arc.io/arc/concepts/stablecoin-native-model)).

Phát hiện tiền nạp phải chỉ index luồng system-emitter và ghi nhận giá trị thô 18 thập phân. Index cả hai luồng sẽ ghi nhận gấp đôi mọi khoản nạp ERC-20; cắt xuống 6 thập phân trước khi ghi nhận sẽ thiếu dust ở mọi khoản nạp ([Exchange deposits](https://docs.arc.io/integrate/exchanges/deposits)). Lab 01 triển khai đúng quy tắc này và test của nó chứng minh log thứ hai bị bỏ qua.

## Sàn phí (fee floor)

Fee market của Arc dùng EIP-1559 với EWMA smoothing cho base fee, sàn base fee tối thiểu 20 Gwei do protocol ép, và trần cứng 20,000 Gwei ([Gas and fees](https://docs.arc.io/arc/references/gas-and-fees)). Cái bẫy thực tế: giao dịch gửi với `maxFeePerGas` dưới sàn 20 Gwei có thể pending vô hạn, fail với lỗi `transaction underpriced`, hoặc bị rớt lặng lẽ mà không có error receipt ([Wallet integration](https://docs.arc.io/integrate/wallets)). Mặc định của Ethereum và L2 thường nằm dưới sàn này, nên logic phí port sang có thể fail lặng lẽ. Luôn clamp `maxFeePerGas` tối thiểu 20 Gwei trước khi gửi.

Phí tính bằng USDC, nên ước tính phí là phép tính đô-la: một transfer 21,000 gas ở sàn 20 Gwei tốn 0.000420 USDC. Dễ dự đoán không có nghĩa là cố định — base fee vẫn di chuyển theo tải — mà là tính theo đơn vị người dùng đã cầm sẵn.

## Bảy failure mode

Mỗi failure mode dưới đây đều có trong hướng dẫn tích hợp chính thức và được mã hóa thành fixture tại [`packages/dual-interface-checker/fixtures/failure-modes.md`](../../packages/dual-interface-checker/fixtures/failure-modes.md):

1. **Hiển thị hai số dư** — hiện native USDC và ERC-20 USDC thành hai dòng riêng. Chúng là một số dư; hiện một dòng.
2. **Lỗi scale thập phân** — scale output `eth_getBalance` theo 6 thập phân thay vì 18, thổi phồng số dư hiển thị gấp 10^12.
3. **Dust vô hình** — tin `balanceOf()` là sự thật đầy đủ trong khi số tiền dưới 1e-6 vẫn tồn tại ở native.
4. **Ghi nhận nạp gấp đôi** — index cả hai luồng Transfer cho cùng một chuyển động.
5. **Ghi nhận nạp thiếu** — cắt số tiền nạp 18 thập phân xuống 6 trước khi ghi nhận.
6. **Rớt giao dịch lặng lẽ vì sàn phí** — gửi dưới 20 Gwei rồi debug một giao dịch chưa từng được chấp nhận.
7. **Hiểu lầm allowance** — trình bày ERC-20 allowance như hạn mức chi tiêu USDC tổng.

## Builder rút ra điều gì

- Coi giá trị native 18 thập phân là nguồn sự thật kế toán; suy ra view 6 thập phân để hiển thị và gọi ERC-20.
- Đối soát hai view trong code và fail rõ ràng khi lệch vượt mức dust, thay vì hiển thị giá trị nào đến sau.
- Dùng checker package trong CI: `arc-dual-check balance <native> <erc20>` và `arc-dual-check fee <gwei>` trả JSON và exit code có ý nghĩa.

## Giới hạn và trạng thái

Chương này mô tả mô hình mainnet đang live theo tài liệu ngày 15/12/2026. EURC và USYC cũng được hỗ trợ native bên cạnh USDC ([Arc Docs](https://docs.arc.io/arc-chain)); chi tiết interface của chúng cần verify lại với tài liệu hiện hành trước khi build — chương này chỉ khẳng định về USDC. Opt-in privacy đang ở trạng thái planned, chưa live, và không thay đổi điều gì trong chương này hôm nay ([System overview](https://docs.arc.io/arc/concepts/system-overview)).

## Checklist

- [ ] Một dòng số dư hợp nhất trên UI; native scale 18, hiển thị 6.
- [ ] Phát hiện nạp chỉ index luồng system-emitter; ghi nhận giá trị thô 18 thập phân.
- [ ] `maxFeePerGas` clamp tối thiểu 20 Gwei trước mọi lần gửi.
- [ ] Giao diện allowance nói rõ nó không giới hạn chi tiêu native-value.
- [ ] Dust được xử lý tường minh trong đối soát; không coi `balanceOf` là sự thật đầy đủ.
- [ ] Lệch view vượt mức dust phải báo lỗi, không phải lựa chọn hiển thị.

## Nguồn

- Arc Docs, Arc Chain overview: https://docs.arc.io/arc-chain
- Stablecoin native model: https://docs.arc.io/arc/concepts/stablecoin-native-model
- Gas and fees: https://docs.arc.io/arc/references/gas-and-fees
- Wallet integration: https://docs.arc.io/integrate/wallets
- Exchange deposits: https://docs.arc.io/integrate/exchanges/deposits
- System overview: https://docs.arc.io/arc/concepts/system-overview

*Hoan nghênh sửa lỗi — mọi khẳng định ở đây đều phải truy được về nguồn phía trên. Xem [CONTRIBUTING.md](../../CONTRIBUTING.md).*

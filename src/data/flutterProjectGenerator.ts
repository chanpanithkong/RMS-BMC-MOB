import JSZip from 'jszip';
import { RmsApiConfig } from '../types/pos';

export interface FlutterGeneratedFile {
  path: string;
  language: 'dart' | 'yaml' | 'markdown';
  summary: string;
  content: string;
}

export function generateFlutterProjectFiles(
  config: RmsApiConfig,
): FlutterGeneratedFile[] {
  const pkgName =
    config.appName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_') || 'rms_bmc_waiter';

  const pubspecYaml = `name: ${pkgName}
description: Tablet Waiter POS application for the RMS-BMC Restaurant Management System.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.2
  provider: ^6.1.2
  shared_preferences: ^2.3.2
  intl: ^0.19.0

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
`;

  const readmeMd = `# RMS-BMC Waiter Tablet App (Flutter)

Production tablet POS client designed exclusively for the **Waiter** role to connect to your existing **RMS-BMC** Next.js web application.

## 1. Install Next to Your Existing RMS-BMC Project

Open PowerShell in \`C:\\Users\\James\\Documents\\next\` and create the Flutter shell, then copy the downloaded \`pubspec.yaml\` and \`lib/\` directory into it:

\`\`\`powershell
cd C:\\Users\\James\\Documents\\next
flutter create ${pkgName} --platforms=android,ios,web
# Replace pubspec.yaml and lib/ inside C:\\Users\\James\\Documents\\next\\${pkgName}
cd ${pkgName}
flutter pub get
\`\`\`

## 2. Configure Your RMS-BMC Server URL

Update \`lib/config/api_config.dart\` (already pre-filled with your chosen settings):
- Base URL: \`${config.baseUrl}\`
- Ensure your Next.js RMS-BMC server listens on your LAN interface so tablets on the restaurant Wi-Fi can reach it:

\`\`\`powershell
cd C:\\Users\\James\\Documents\\next\\RMS-BMC
npm run dev -- -H 0.0.0.0 -p 3000
\`\`\`

## 3. Run on a Tablet (Android / iPad) or Browser Preview

\`\`\`powershell
flutter run -d chrome          # Fast landscape preview
flutter run                    # Connected Android / iPad tablet
flutter build apk --release    # Production APK for floor tablets
\`\`\`

## 4. Expected RMS-BMC REST API Contracts

| Action | Method & Path | Payload / Response |
| :--- | :--- | :--- |
| Waiter PIN Auth | \`POST ${config.pinLoginEndpoint}\` | Body: \`{ "pin": "1024", "role": "waiter" }\` -> \`{ "token": "...", "waiter": { "id", "name", "section" } }\` |
| Fetch Floor Tables | \`GET ${config.tablesEndpoint}\` | \`[{ "id", "number", "zone", "capacity", "guests", "status", "seatedAt" }]\` |
| Fetch Menu Catalog | \`GET ${config.menuEndpoint}\` | \`[{ "id", "sku", "name", "category", "defaultCourse", "price", "prepMinutes", "available", "description", "imageUrl", "modifierGroups" }]\` |
| Fire Table Order | \`POST ${config.ordersEndpoint}\` | Body: \`{ "tableId", "waiterId", "items": [{ "menuItemId", "quantity", "seatNumber", "course", "holdCourse", "notes", "modifiers" }] }\` |
| Fetch Active Tickets | \`GET ${config.ordersEndpoint}?status=active\` | \`[{ "id", "ticketNumber", "tableId", "tableNumber", "waiterName", "status", "firedAt", "subtotal", "items" }]\` |
| Update Ticket Status | \`PATCH ${config.ticketStatusEndpoint}\` | Body: \`{ "status": "served" }\` |

If your existing Next.js RMS-BMC API uses slightly different JSON field names, adjust the \`fromJson\` factories in \`lib/models/\` and endpoint paths in \`lib/config/api_config.dart\`.
`;

  const apiConfigDart = `class ApiConfig {
  static const String baseUrl = '${config.baseUrl}';
  static const String pinLoginPath = '${config.pinLoginEndpoint}';
  static const String tablesPath = '${config.tablesEndpoint}';
  static const String menuPath = '${config.menuEndpoint}';
  static const String ordersPath = '${config.ordersEndpoint}';
  static const String ticketStatusPath = '${config.ticketStatusEndpoint}';

  static const double taxRate = ${(config.taxRatePercent / 100).toFixed(4)};
  static const double serviceChargeRate = ${(config.serviceChargePercent / 100).toFixed(4)};
  static const String currencySymbol = '${config.currencySymbol}';
  static const Duration requestTimeout = Duration(seconds: 12);
  static const Duration ticketPollInterval = Duration(seconds: ${config.pollIntervalSeconds});

  static String resolveTicketStatusPath(String ticketId) {
    return ticketStatusPath.replaceAll(':id', ticketId);
  }
}
`;

  const waiterModelDart = `class WaiterModel {
  final String id;
  final String name;
  final String role;
  final String section;

  const WaiterModel({
    required this.id,
    required this.name,
    required this.role,
    required this.section,
  });

  factory WaiterModel.fromJson(Map<String, dynamic> json) {
    return WaiterModel(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? 'Waiter').toString(),
      role: (json['role'] ?? 'waiter').toString(),
      section: (json['section'] ?? 'Main Dining').toString(),
    );
  }
}
`;

  const tableModelDart = `enum DiningTableStatus {
  open,
  seated,
  ordered,
  ready,
  billRequested,
}

class DiningTableModel {
  final String id;
  final String number;
  final String zone;
  final int capacity;
  final int guests;
  final DiningTableStatus status;
  final String? seatedAt;
  final String? assignedWaiterName;

  const DiningTableModel({
    required this.id,
    required this.number,
    required this.zone,
    required this.capacity,
    required this.guests,
    required this.status,
    this.seatedAt,
    this.assignedWaiterName,
  });

  factory DiningTableModel.fromJson(Map<String, dynamic> json) {
    return DiningTableModel(
      id: (json['id'] ?? '').toString(),
      number: (json['number'] ?? json['tableNumber'] ?? '').toString(),
      zone: (json['zone'] ?? 'Main Dining').toString(),
      capacity: (json['capacity'] as num?)?.toInt() ?? 4,
      guests: (json['guests'] as num?)?.toInt() ?? 0,
      status: _parseStatus((json['status'] ?? 'open').toString()),
      seatedAt: json['seatedAt']?.toString(),
      assignedWaiterName: json['assignedWaiterName']?.toString(),
    );
  }

  DiningTableModel copyWith({
    int? guests,
    DiningTableStatus? status,
    String? seatedAt,
    String? assignedWaiterName,
  }) {
    return DiningTableModel(
      id: id,
      number: number,
      zone: zone,
      capacity: capacity,
      guests: guests ?? this.guests,
      status: status ?? this.status,
      seatedAt: seatedAt ?? this.seatedAt,
      assignedWaiterName: assignedWaiterName ?? this.assignedWaiterName,
    );
  }

  static DiningTableStatus _parseStatus(String raw) {
    switch (raw.toLowerCase()) {
      case 'seated':
        return DiningTableStatus.seated;
      case 'ordered':
      case 'preparing':
        return DiningTableStatus.ordered;
      case 'ready':
        return DiningTableStatus.ready;
      case 'bill_requested':
      case 'billrequested':
        return DiningTableStatus.billRequested;
      default:
        return DiningTableStatus.open;
    }
  }
}
`;

  const menuItemModelDart = `class ModifierOptionModel {
  final String id;
  final String label;
  final double priceDelta;

  const ModifierOptionModel({
    required this.id,
    required this.label,
    required this.priceDelta,
  });

  factory ModifierOptionModel.fromJson(Map<String, dynamic> json) {
    return ModifierOptionModel(
      id: (json['id'] ?? '').toString(),
      label: (json['label'] ?? json['name'] ?? '').toString(),
      priceDelta: (json['priceDelta'] ?? json['price'] ?? 0).toDouble(),
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'label': label,
        'priceDelta': priceDelta,
      };
}

class ModifierGroupModel {
  final String id;
  final String name;
  final bool required;
  final bool multiSelect;
  final List<ModifierOptionModel> options;

  const ModifierGroupModel({
    required this.id,
    required this.name,
    required this.required,
    required this.multiSelect,
    required this.options,
  });

  factory ModifierGroupModel.fromJson(Map<String, dynamic> json) {
    final rawOptions = (json['options'] as List<dynamic>? ?? []);
    return ModifierGroupModel(
      id: (json['id'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      required: json['required'] == true,
      multiSelect: json['multiSelect'] == true,
      options: rawOptions
          .map((e) => ModifierOptionModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class MenuItemModel {
  final String id;
  final String sku;
  final String name;
  final String category;
  final String defaultCourse;
  final double price;
  final int prepMinutes;
  final String description;
  final bool available;
  final String? imageUrl;
  final List<ModifierGroupModel> modifierGroups;

  const MenuItemModel({
    required this.id,
    required this.sku,
    required this.name,
    required this.category,
    required this.defaultCourse,
    required this.price,
    required this.prepMinutes,
    required this.description,
    required this.available,
    this.imageUrl,
    this.modifierGroups = const [],
  });

  factory MenuItemModel.fromJson(Map<String, dynamic> json) {
    final groups = (json['modifierGroups'] as List<dynamic>? ?? [])
        .map((e) => ModifierGroupModel.fromJson(e as Map<String, dynamic>))
        .toList();

    return MenuItemModel(
      id: (json['id'] ?? '').toString(),
      sku: (json['sku'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      category: (json['category'] ?? 'Mains').toString(),
      defaultCourse: (json['defaultCourse'] ?? json['category'] ?? 'Mains').toString(),
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      prepMinutes: (json['prepMinutes'] as num?)?.toInt() ?? 10,
      description: (json['description'] ?? '').toString(),
      available: json['available'] != false,
      imageUrl: json['imageUrl']?.toString(),
      modifierGroups: groups,
    );
  }
}
`;

  const orderModelDart = `import 'menu_item_model.dart';

class OrderLineItemModel {
  final String lineId;
  final String menuItemId;
  final String name;
  final double unitPrice;
  final int quantity;
  final String course;
  final int seatNumber;
  final List<ModifierOptionModel> modifiers;
  final String notes;
  final bool holdCourse;

  const OrderLineItemModel({
    required this.lineId,
    required this.menuItemId,
    required this.name,
    required this.unitPrice,
    required this.quantity,
    required this.course,
    required this.seatNumber,
    required this.modifiers,
    required this.notes,
    required this.holdCourse,
  });

  double get lineTotal => unitPrice * quantity;

  OrderLineItemModel copyWith({
    int? quantity,
    bool? holdCourse,
    String? notes,
  }) {
    return OrderLineItemModel(
      lineId: lineId,
      menuItemId: menuItemId,
      name: name,
      unitPrice: unitPrice,
      quantity: quantity ?? this.quantity,
      course: course,
      seatNumber: seatNumber,
      modifiers: modifiers,
      notes: notes ?? this.notes,
      holdCourse: holdCourse ?? this.holdCourse,
    );
  }

  Map<String, dynamic> toApiPayload() => {
        'menuItemId': menuItemId,
        'name': name,
        'unitPrice': unitPrice,
        'quantity': quantity,
        'course': course,
        'seatNumber': seatNumber,
        'modifiers': modifiers.map((m) => m.toJson()).toList(),
        'notes': notes,
        'holdCourse': holdCourse,
      };

  factory OrderLineItemModel.fromJson(Map<String, dynamic> json) {
    final mods = (json['modifiers'] as List<dynamic>? ?? [])
        .map((e) => ModifierOptionModel.fromJson(e as Map<String, dynamic>))
        .toList();

    return OrderLineItemModel(
      lineId: (json['lineId'] ?? json['id'] ?? '').toString(),
      menuItemId: (json['menuItemId'] ?? '').toString(),
      name: (json['name'] ?? '').toString(),
      unitPrice: (json['unitPrice'] as num?)?.toDouble() ?? 0.0,
      quantity: (json['quantity'] as num?)?.toInt() ?? 1,
      course: (json['course'] ?? 'Mains').toString(),
      seatNumber: (json['seatNumber'] as num?)?.toInt() ?? 1,
      modifiers: mods,
      notes: (json['notes'] ?? '').toString(),
      holdCourse: json['holdCourse'] == true,
    );
  }
}

class KitchenTicketModel {
  final String id;
  final String ticketNumber;
  final String tableId;
  final String tableNumber;
  final String waiterName;
  final String status;
  final String firedAt;
  final double subtotal;
  final List<OrderLineItemModel> items;

  const KitchenTicketModel({
    required this.id,
    required this.ticketNumber,
    required this.tableId,
    required this.tableNumber,
    required this.waiterName,
    required this.status,
    required this.firedAt,
    required this.subtotal,
    required this.items,
  });

  factory KitchenTicketModel.fromJson(Map<String, dynamic> json) {
    final rawItems = (json['items'] as List<dynamic>? ?? []);
    return KitchenTicketModel(
      id: (json['id'] ?? '').toString(),
      ticketNumber: (json['ticketNumber'] ?? json['id'] ?? '').toString(),
      tableId: (json['tableId'] ?? '').toString(),
      tableNumber: (json['tableNumber'] ?? '').toString(),
      waiterName: (json['waiterName'] ?? '').toString(),
      status: (json['status'] ?? 'queued').toString(),
      firedAt: (json['firedAt'] ?? '').toString(),
      subtotal: (json['subtotal'] as num?)?.toDouble() ?? 0.0,
      items: rawItems
          .map((e) => OrderLineItemModel.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}
`;

  const rmsApiServiceDart = `import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_config.dart';
import '../models/menu_item_model.dart';
import '../models/order_model.dart';
import '../models/table_model.dart';
import '../models/waiter_model.dart';

class RmsApiException implements Exception {
  final String message;
  final int? statusCode;

  RmsApiException(this.message, {this.statusCode});

  @override
  String toString() => 'RmsApiException(\$statusCode): \$message';
}

class RmsApiService {
  final http.Client _client;
  String? _authToken;

  RmsApiService({http.Client? client}) : _client = client ?? http.Client();

  void setAuthToken(String? token) {
    _authToken = token;
  }

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (_authToken != null && _authToken!.isNotEmpty)
          'Authorization': 'Bearer \$_authToken',
      };

  Uri _uri(String path, [Map<String, String>? query]) {
    final normalizedBase = ApiConfig.baseUrl.endsWith('/')
        ? ApiConfig.baseUrl.substring(0, ApiConfig.baseUrl.length - 1)
        : ApiConfig.baseUrl;
    final normalizedPath = path.startsWith('/') ? path : '/\$path';
    return Uri.parse('\$normalizedBase\$normalizedPath')
        .replace(queryParameters: query);
  }

  Future<({String token, WaiterModel waiter})> loginWithPin(String pin) async {
    final response = await _client
        .post(
          _uri(ApiConfig.pinLoginPath),
          headers: _headers,
          body: jsonEncode({'pin': pin, 'role': 'waiter'}),
        )
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw RmsApiException(
        'Waiter PIN rejected by RMS-BMC server.',
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(response.body) as Map<String, dynamic>;
    final token = (decoded['token'] ?? decoded['accessToken'] ?? '').toString();
    final waiterJson =
        (decoded['waiter'] ?? decoded['user'] ?? decoded) as Map<String, dynamic>;

    setAuthToken(token);
    return (token: token, waiter: WaiterModel.fromJson(waiterJson));
  }

  Future<List<DiningTableModel>> fetchTables() async {
    final response = await _client
        .get(_uri(ApiConfig.tablesPath), headers: _headers)
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode != 200) {
      throw RmsApiException(
        'Failed to load dining floor tables.',
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(response.body);
    final list = decoded is List
        ? decoded
        : (decoded['tables'] ?? decoded['data'] ?? []) as List<dynamic>;

    return list
        .map((e) => DiningTableModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<MenuItemModel>> fetchMenu() async {
    final response = await _client
        .get(_uri(ApiConfig.menuPath), headers: _headers)
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode != 200) {
      throw RmsApiException(
        'Failed to load restaurant menu.',
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(response.body);
    final list = decoded is List
        ? decoded
        : (decoded['items'] ?? decoded['menu'] ?? decoded['data'] ?? []) as List<dynamic>;

    return list
        .map((e) => MenuItemModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<KitchenTicketModel> submitOrder({
    required String tableId,
    required String tableNumber,
    required String waiterId,
    required List<OrderLineItemModel> items,
  }) async {
    final payload = {
      'tableId': tableId,
      'tableNumber': tableNumber,
      'waiterId': waiterId,
      'items': items.map((i) => i.toApiPayload()).toList(),
    };

    final response = await _client
        .post(
          _uri(ApiConfig.ordersPath),
          headers: _headers,
          body: jsonEncode(payload),
        )
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw RmsApiException(
        'Could not fire order to RMS-BMC kitchen.',
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(response.body) as Map<String, dynamic>;
    final ticketJson =
        (decoded['order'] ?? decoded['ticket'] ?? decoded) as Map<String, dynamic>;
    return KitchenTicketModel.fromJson(ticketJson);
  }

  Future<List<KitchenTicketModel>> fetchActiveTickets() async {
    final response = await _client
        .get(
          _uri(ApiConfig.ordersPath, {'status': 'active'}),
          headers: _headers,
        )
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode != 200) {
      throw RmsApiException(
        'Failed to load active kitchen tickets.',
        statusCode: response.statusCode,
      );
    }

    final decoded = jsonDecode(response.body);
    final list = decoded is List
        ? decoded
        : (decoded['orders'] ?? decoded['tickets'] ?? decoded['data'] ?? []) as List<dynamic>;

    return list
        .map((e) => KitchenTicketModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> updateTicketStatus(String ticketId, String nextStatus) async {
    final path = ApiConfig.resolveTicketStatusPath(ticketId);
    final response = await _client
        .patch(
          _uri(path),
          headers: _headers,
          body: jsonEncode({'status': nextStatus}),
        )
        .timeout(ApiConfig.requestTimeout);

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw RmsApiException(
        'Failed to update ticket status.',
        statusCode: response.statusCode,
      );
    }
  }
}
`;

  const waiterProviderDart = `import 'dart:async';
import 'package:flutter/foundation.dart';
import '../config/api_config.dart';
import '../models/menu_item_model.dart';
import '../models/order_model.dart';
import '../models/table_model.dart';
import '../models/waiter_model.dart';
import '../services/rms_api_service.dart';

class WaiterPosProvider extends ChangeNotifier {
  final RmsApiService apiService;

  WaiterModel? _activeWaiter;
  List<DiningTableModel> _tables = [];
  List<MenuItemModel> _menu = [];
  List<KitchenTicketModel> _tickets = [];
  String? _selectedTableId;
  final Map<String, List<OrderLineItemModel>> _draftsByTable = {};

  bool _isLoading = false;
  bool _isSubmittingOrder = false;
  String? _errorMessage;
  Timer? _pollTimer;

  WaiterPosProvider({required this.apiService});

  WaiterModel? get activeWaiter => _activeWaiter;
  List<DiningTableModel> get tables => _tables;
  List<MenuItemModel> get menu => _menu;
  List<KitchenTicketModel> get tickets => _tickets;
  bool get isLoading => _isLoading;
  bool get isSubmittingOrder => _isSubmittingOrder;
  String? get errorMessage => _errorMessage;

  DiningTableModel? get selectedTable {
    if (_tables.isEmpty) return null;
    if (_selectedTableId == null) return _tables.first;
    return _tables.firstWhere(
      (t) => t.id == _selectedTableId,
      orElse: () => _tables.first,
    );
  }

  List<OrderLineItemModel> get currentDraftItems {
    final table = selectedTable;
    if (table == null) return [];
    return _draftsByTable[table.id] ?? [];
  }

  double get draftSubtotal =>
      currentDraftItems.fold(0.0, (sum, item) => sum + item.lineTotal);

  double get draftTax => draftSubtotal * ApiConfig.taxRate;

  double get draftServiceCharge => draftSubtotal * ApiConfig.serviceChargeRate;

  double get draftGrandTotal => draftSubtotal + draftTax + draftServiceCharge;

  int get readyTicketCount =>
      _tickets.where((t) => t.status.toLowerCase() == 'ready').length;

  Future<bool> signInWithPin(String pin) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final result = await apiService.loginWithPin(pin);
      _activeWaiter = result.waiter;
      await syncWorkspace();
      _startPolling();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  void signOut() {
    _pollTimer?.cancel();
    apiService.setAuthToken(null);
    _activeWaiter = null;
    notifyListeners();
  }

  Future<void> syncWorkspace() async {
    try {
      final results = await Future.wait([
        apiService.fetchTables(),
        apiService.fetchMenu(),
        apiService.fetchActiveTickets(),
      ]);
      _tables = results[0] as List<DiningTableModel>;
      _menu = results[1] as List<MenuItemModel>;
      _tickets = results[2] as List<KitchenTicketModel>;
      _selectedTableId ??= _tables.isNotEmpty ? _tables.first.id : null;
      _errorMessage = null;
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
    }
  }

  void selectTable(String tableId) {
    _selectedTableId = tableId;
    notifyListeners();
  }

  void addItemToDraft(OrderLineItemModel line) {
    final table = selectedTable;
    if (table == null) return;
    final current = List<OrderLineItemModel>.from(_draftsByTable[table.id] ?? []);
    current.add(line);
    _draftsByTable[table.id] = current;
    notifyListeners();
  }

  void updateDraftQuantity(String lineId, int delta) {
    final table = selectedTable;
    if (table == null) return;
    final current = List<OrderLineItemModel>.from(_draftsByTable[table.id] ?? []);
    final index = current.indexWhere((e) => e.lineId == lineId);
    if (index == -1) return;

    final nextQty = current[index].quantity + delta;
    if (nextQty <= 0) {
      current.removeAt(index);
    } else {
      current[index] = current[index].copyWith(quantity: nextQty);
    }
    _draftsByTable[table.id] = current;
    notifyListeners();
  }

  void toggleHoldCourse(String lineId) {
    final table = selectedTable;
    if (table == null) return;
    final current = List<OrderLineItemModel>.from(_draftsByTable[table.id] ?? []);
    final index = current.indexWhere((e) => e.lineId == lineId);
    if (index == -1) return;

    current[index] =
        current[index].copyWith(holdCourse: !current[index].holdCourse);
    _draftsByTable[table.id] = current;
    notifyListeners();
  }

  void clearDraftForSelectedTable() {
    final table = selectedTable;
    if (table == null) return;
    _draftsByTable[table.id] = [];
    notifyListeners();
  }

  Future<bool> fireDraftToKitchen() async {
    final table = selectedTable;
    final waiter = _activeWaiter;
    final items = currentDraftItems;
    if (table == null || waiter == null || items.isEmpty) return false;

    _isSubmittingOrder = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final created = await apiService.submitOrder(
        tableId: table.id,
        tableNumber: table.number,
        waiterId: waiter.id,
        items: items,
      );
      _tickets = [created, ..._tickets];
      _draftsByTable[table.id] = [];
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _isSubmittingOrder = false;
      notifyListeners();
    }
  }

  Future<void> markTicketServed(String ticketId) async {
    try {
      await apiService.updateTicketStatus(ticketId, 'served');
      await syncWorkspace();
    } catch (e) {
      _errorMessage = e.toString();
      notifyListeners();
    }
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(ApiConfig.ticketPollInterval, (_) {
      syncWorkspace();
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }
}
`;

  const mainDart = `import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'providers/waiter_pos_provider.dart';
import 'screens/pin_login_screen.dart';
import 'screens/tablet_shell_screen.dart';
import 'services/rms_api_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  runApp(const RmsBmcWaiterApp());
}

class RmsBmcWaiterApp extends StatelessWidget {
  const RmsBmcWaiterApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => WaiterPosProvider(apiService: RmsApiService()),
      child: MaterialApp(
        title: 'RMS-BMC Waiter Tablet',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          scaffoldBackgroundColor: const Color(0xFFF7F7F5),
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF0F5132),
            surface: Colors.white,
          ),
          cardTheme: const CardThemeData(
            elevation: 0,
            color: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.all(Radius.circular(12)),
              side: BorderSide(color: Color(0xFFE4E4E7)),
            ),
          ),
        ),
        home: Consumer<WaiterPosProvider>(
          builder: (context, pos, _) {
            if (pos.activeWaiter == null) {
              return const PinLoginScreen();
            }
            return const TabletShellScreen();
          },
        ),
      ),
    );
  }
}
`;

  const pinLoginScreenDart = `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/waiter_pos_provider.dart';

class PinLoginScreen extends StatefulWidget {
  const PinLoginScreen({super.key});

  @override
  State<PinLoginScreen> createState() => _PinLoginScreenState();
}

class _PinLoginScreenState extends State<PinLoginScreen> {
  String _pin = '';

  Future<void> _appendDigit(String digit) async {
    if (_pin.length >= 4) return;
    setState(() => _pin += digit);

    if (_pin.length == 4) {
      final pos = context.read<WaiterPosProvider>();
      final ok = await pos.signInWithPin(_pin);
      if (!ok && mounted) {
        setState(() => _pin = '');
      }
    }
  }

  void _backspace() {
    if (_pin.isEmpty) return;
    setState(() => _pin = _pin.substring(0, _pin.length - 1));
  }

  @override
  Widget build(BuildContext context) {
    final pos = context.watch<WaiterPosProvider>();

    return Scaffold(
      body: Center(
        child: Container(
          width: 440,
          padding: const EdgeInsets.all(32),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFE4E4E7)),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(
                'RMS-BMC Waiter Tablet',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 6),
              const Text(
                'Enter your 4-digit waitstaff PIN to open floor ordering.',
                style: TextStyle(fontSize: 13, color: Color(0xFF71717A)),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(4, (index) {
                  final filled = index < _pin.length;
                  return Container(
                    width: 52,
                    height: 52,
                    margin: const EdgeInsets.symmetric(horizontal: 6),
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: filled ? const Color(0xFF0F5132) : const Color(0xFFFAFAFA),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                        color: filled ? const Color(0xFF0F5132) : const Color(0xFFD4D4D8),
                      ),
                    ),
                    child: Text(
                      filled ? '•' : '',
                      style: const TextStyle(color: Colors.white, fontSize: 22),
                    ),
                  );
                }),
              ),
              if (pos.errorMessage != null) ...[
                const SizedBox(height: 12),
                Text(
                  pos.errorMessage!,
                  style: const TextStyle(color: Color(0xFFB91C1C), fontSize: 12),
                  textAlign: TextAlign.center,
                ),
              ],
              const SizedBox(height: 24),
              GridView.count(
                shrinkWrap: true,
                crossAxisCount: 3,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1.7,
                physics: const NeverScrollableScrollPhysics(),
                children: [
                  for (final d in ['1', '2', '3', '4', '5', '6', '7', '8', '9'])
                    OutlinedButton(
                      onPressed: pos.isLoading ? null : () => _appendDigit(d),
                      child: Text(d, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
                    ),
                  OutlinedButton(
                    onPressed: pos.isLoading ? null : () => setState(() => _pin = ''),
                    child: const Text('Clear'),
                  ),
                  OutlinedButton(
                    onPressed: pos.isLoading ? null : () => _appendDigit('0'),
                    child: const Text('0', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),
                  ),
                  OutlinedButton(
                    onPressed: pos.isLoading ? null : _backspace,
                    child: const Icon(Icons.backspace_outlined, size: 20),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`;

  const tabletShellScreenDart = `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/waiter_pos_provider.dart';
import 'floor_plan_screen.dart';
import 'kitchen_queue_screen.dart';
import 'order_entry_screen.dart';

class TabletShellScreen extends StatefulWidget {
  const TabletShellScreen({super.key});

  @override
  State<TabletShellScreen> createState() => _TabletShellScreenState();
}

class _TabletShellScreenState extends State<TabletShellScreen> {
  int _selectedIndex = 0;

  void _openOrderEntryForTable(String tableId) {
    context.read<WaiterPosProvider>().selectTable(tableId);
    setState(() => _selectedIndex = 1);
  }

  @override
  Widget build(BuildContext context) {
    final pos = context.watch<WaiterPosProvider>();

    final screens = [
      FloorPlanScreen(onOpenOrderEntry: _openOrderEntryForTable),
      const OrderEntryScreen(),
      const KitchenQueueScreen(),
    ];

    return Scaffold(
      body: Row(
        children: [
          NavigationRail(
            selectedIndex: _selectedIndex,
            extended: true,
            minExtendedWidth: 210,
            backgroundColor: Colors.white,
            onDestinationSelected: (idx) => setState(() => _selectedIndex = idx),
            leading: Padding(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'RMS-BMC Waiter',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    pos.activeWaiter?.name ?? 'Waiter',
                    style: const TextStyle(fontSize: 12, color: Color(0xFF71717A)),
                  ),
                ],
              ),
            ),
            trailing: Expanded(
              child: Align(
                alignment: Alignment.bottomLeft,
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: OutlinedButton.icon(
                    onPressed: pos.signOut,
                    icon: const Icon(Icons.logout, size: 18),
                    label: const Text('Switch Waiter'),
                  ),
                ),
              ),
            ),
            destinations: [
              const NavigationRailDestination(
                icon: Icon(Icons.grid_view_outlined),
                selectedIcon: Icon(Icons.grid_view),
                label: Text('Floor Plan'),
              ),
              const NavigationRailDestination(
                icon: Icon(Icons.restaurant_menu_outlined),
                selectedIcon: Icon(Icons.restaurant_menu),
                label: Text('Order Entry'),
              ),
              NavigationRailDestination(
                icon: const Icon(Icons.notifications_none),
                selectedIcon: const Icon(Icons.notifications),
                label: Text(
                  pos.readyTicketCount > 0
                      ? 'Kitchen (\${pos.readyTicketCount})'
                      : 'Kitchen Queue',
                ),
              ),
            ],
          ),
          const VerticalDivider(width: 1, color: Color(0xFFE4E4E7)),
          Expanded(child: screens[_selectedIndex]),
        ],
      ),
    );
  }
}
`;

  const floorPlanScreenDart = `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/table_model.dart';
import '../providers/waiter_pos_provider.dart';

class FloorPlanScreen extends StatefulWidget {
  final void Function(String tableId) onOpenOrderEntry;

  const FloorPlanScreen({super.key, required this.onOpenOrderEntry});

  @override
  State<FloorPlanScreen> createState() => _FloorPlanScreenState();
}

class _FloorPlanScreenState extends State<FloorPlanScreen> {
  String _zoneFilter = 'All Zones';

  @override
  Widget build(BuildContext context) {
    final pos = context.watch<WaiterPosProvider>();
    final zones = ['All Zones', ...pos.tables.map((t) => t.zone).toSet()];
    final filtered = _zoneFilter == 'All Zones'
        ? pos.tables
        : pos.tables.where((t) => t.zone == _zoneFilter).toList();

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Dining Room Floor Plan',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
              ),
              Row(
                children: [
                  SegmentedButton<String>(
                    segments: zones
                        .map((z) => ButtonSegment(value: z, label: Text(z)))
                        .toList(),
                    selected: {_zoneFilter},
                    onSelectionChanged: (next) =>
                        setState(() => _zoneFilter = next.first),
                  ),
                  const SizedBox(width: 12),
                  IconButton.outlined(
                    tooltip: 'Sync tables from RMS-BMC',
                    onPressed: pos.syncWorkspace,
                    icon: const Icon(Icons.refresh),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 20),
          Expanded(
            child: GridView.builder(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 4,
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
                childAspectRatio: 1.35,
              ),
              itemCount: filtered.length,
              itemBuilder: (context, idx) {
                final table = filtered[idx];
                return InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => widget.onOpenOrderEntry(table.id),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                table.number,
                                style: const TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(
                                '\${table.guests}/\${table.capacity} seats',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: Color(0xFF71717A),
                                ),
                              ),
                            ],
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _statusText(table.status),
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w600,
                                  color: _statusColor(table.status),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                table.zone,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: Color(0xFF71717A),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  String _statusText(DiningTableStatus status) {
    switch (status) {
      case DiningTableStatus.open:
        return 'Available';
      case DiningTableStatus.seated:
        return 'Seated — Taking Order';
      case DiningTableStatus.ordered:
        return 'Kitchen Preparing';
      case DiningTableStatus.ready:
        return 'Ready to Serve';
      case DiningTableStatus.billRequested:
        return 'Bill Requested';
    }
  }

  Color _statusColor(DiningTableStatus status) {
    switch (status) {
      case DiningTableStatus.ready:
        return const Color(0xFF0F5132);
      case DiningTableStatus.ordered:
        return const Color(0xFFB45309);
      case DiningTableStatus.billRequested:
        return const Color(0xFFB91C1C);
      default:
        return const Color(0xFF27272A);
    }
  }
}
`;

  const orderEntryScreenDart = `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config/api_config.dart';
import '../models/menu_item_model.dart';
import '../models/order_model.dart';
import '../providers/waiter_pos_provider.dart';

class OrderEntryScreen extends StatefulWidget {
  const OrderEntryScreen({super.key});

  @override
  State<OrderEntryScreen> createState() => _OrderEntryScreenState();
}

class _OrderEntryScreenState extends State<OrderEntryScreen> {
  String _selectedCategory = 'All';
  String _search = '';
  int _activeSeat = 1;

  void _quickAdd(WaiterPosProvider pos, MenuItemModel item) {
    if (!item.available) return;
    pos.addItemToDraft(
      OrderLineItemModel(
        lineId: DateTime.now().microsecondsSinceEpoch.toString(),
        menuItemId: item.id,
        name: item.name,
        unitPrice: item.price,
        quantity: 1,
        course: item.defaultCourse,
        seatNumber: _activeSeat,
        modifiers: const [],
        notes: '',
        holdCourse: false,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pos = context.watch<WaiterPosProvider>();
    final table = pos.selectedTable;
    final categories = ['All', ...pos.menu.map((m) => m.category).toSet()];

    final filteredMenu = pos.menu.where((item) {
      final matchesCat =
          _selectedCategory == 'All' || item.category == _selectedCategory;
      final matchesQuery = _search.isEmpty ||
          item.name.toLowerCase().contains(_search.toLowerCase()) ||
          item.sku.toLowerCase().contains(_search.toLowerCase());
      return matchesCat && matchesQuery;
    }).toList();

    return Row(
      children: [
        Expanded(
          flex: 7,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    DropdownButton<String>(
                      value: table?.id,
                      items: pos.tables
                          .map(
                            (t) => DropdownMenuItem(
                              value: t.id,
                              child: Text('\${t.number} · \${t.zone}'),
                            ),
                          )
                          .toList(),
                      onChanged: (val) {
                        if (val != null) pos.selectTable(val);
                      },
                    ),
                    const SizedBox(width: 16),
                    for (final s in [1, 2, 3, 4])
                      Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ChoiceChip(
                          label: Text('S\$s'),
                          selected: _activeSeat == s,
                          onSelected: (_) => setState(() => _activeSeat = s),
                        ),
                      ),
                    const Spacer(),
                    SizedBox(
                      width: 240,
                      child: TextField(
                        decoration: const InputDecoration(
                          hintText: 'Search dish or SKU...',
                          prefixIcon: Icon(Icons.search, size: 18),
                          isDense: true,
                          border: OutlineInputBorder(),
                        ),
                        onChanged: (v) => setState(() => _search = v),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: categories.map((cat) {
                      final active = cat == _selectedCategory;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(cat),
                          selected: active,
                          onSelected: (_) =>
                              setState(() => _selectedCategory = cat),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 16),
                Expanded(
                  child: GridView.builder(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 3,
                      crossAxisSpacing: 14,
                      mainAxisSpacing: 14,
                      childAspectRatio: 1.3,
                    ),
                    itemCount: filteredMenu.length,
                    itemBuilder: (context, idx) {
                      final item = filteredMenu[idx];
                      return Card(
                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: item.available
                              ? () => _quickAdd(pos, item)
                              : null,
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        item.name,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                          fontSize: 15,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      '\${ApiConfig.currencySymbol}\${item.price.toStringAsFixed(2)}',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                                Text(
                                  item.available
                                      ? '\${item.prepMinutes} min · \${item.category}'
                                      : '86 Sold Out',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: Color(0xFF71717A),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
        ),
        const VerticalDivider(width: 1, color: Color(0xFFE4E4E7)),
        Expanded(
          flex: 4,
          child: Container(
            color: Colors.white,
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '\${table?.number ?? "Table"} Ticket',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if (pos.currentDraftItems.isNotEmpty)
                      TextButton(
                        onPressed: pos.clearDraftForSelectedTable,
                        child: const Text('Clear'),
                      ),
                  ],
                ),
                const Divider(),
                Expanded(
                  child: pos.currentDraftItems.isEmpty
                      ? const Center(
                          child: Text(
                            'Tap menu dishes to add to this table ticket.',
                            style: TextStyle(color: Color(0xFF71717A)),
                          ),
                        )
                      : ListView.separated(
                          itemCount: pos.currentDraftItems.length,
                          separatorBuilder: (_, __) => const Divider(height: 16),
                          itemBuilder: (context, idx) {
                            final line = pos.currentDraftItems[idx];
                            return Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        line.name,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w600),
                                      ),
                                      Text(
                                        'Seat \${line.seatNumber} · \${line.course}',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: Color(0xFF71717A),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                IconButton(
                                  onPressed: () =>
                                      pos.updateDraftQuantity(line.lineId, -1),
                                  icon: const Icon(Icons.remove_circle_outline),
                                ),
                                Text('\${line.quantity}'),
                                IconButton(
                                  onPressed: () =>
                                      pos.updateDraftQuantity(line.lineId, 1),
                                  icon: const Icon(Icons.add_circle_outline),
                                ),
                              ],
                            );
                          },
                        ),
                ),
                const Divider(),
                _totalRow('Subtotal', pos.draftSubtotal),
                _totalRow('Tax', pos.draftTax),
                _totalRow('Service', pos.draftServiceCharge),
                const SizedBox(height: 6),
                _totalRow('Total', pos.draftGrandTotal, bold: true),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  height: 50,
                  child: FilledButton.icon(
                    onPressed:
                        pos.currentDraftItems.isEmpty || pos.isSubmittingOrder
                            ? null
                            : () async {
                                final ok = await pos.fireDraftToKitchen();
                                if (ok && context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(
                                      content: Text('Order fired to RMS-BMC kitchen.'),
                                    ),
                                  );
                                }
                              },
                    icon: const Icon(Icons.local_fire_department),
                    label: Text(
                      pos.isSubmittingOrder
                          ? 'Sending...'
                          : 'Fire Order to Kitchen',
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _totalRow(String label, double value, {bool bold = false}) {
    final style = TextStyle(
      fontSize: bold ? 15 : 13,
      fontWeight: bold ? FontWeight.w700 : FontWeight.w400,
    );
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: style),
          Text(
            '\${ApiConfig.currencySymbol}\${value.toStringAsFixed(2)}',
            style: style,
          ),
        ],
      ),
    );
  }
}
`;

  const kitchenQueueScreenDart = `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/waiter_pos_provider.dart';

class KitchenQueueScreen extends StatelessWidget {
  const KitchenQueueScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final pos = context.watch<WaiterPosProvider>();

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Kitchen Pass & Active Tickets',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
              ),
              OutlinedButton.icon(
                onPressed: pos.syncWorkspace,
                icon: const Icon(Icons.refresh, size: 18),
                label: const Text('Refresh'),
              ),
            ],
          ),
          const SizedBox(height: 20),
          Expanded(
            child: pos.tickets.isEmpty
                ? const Center(child: Text('No active tickets in kitchen queue.'))
                : GridView.builder(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 3,
                      crossAxisSpacing: 16,
                      mainAxisSpacing: 16,
                      childAspectRatio: 1.05,
                    ),
                    itemCount: pos.tickets.length,
                    itemBuilder: (context, idx) {
                      final ticket = pos.tickets[idx];
                      final isReady = ticket.status.toLowerCase() == 'ready';
                      return Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    '\${ticket.tableNumber} · \${ticket.ticketNumber}',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 16,
                                    ),
                                  ),
                                  Text(
                                    ticket.status.toUpperCase(),
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: isReady
                                          ? const Color(0xFF0F5132)
                                          : const Color(0xFFB45309),
                                    ),
                                  ),
                                ],
                              ),
                              const Divider(height: 20),
                              Expanded(
                                child: ListView(
                                  children: ticket.items
                                      .map(
                                        (item) => Padding(
                                          padding:
                                              const EdgeInsets.only(bottom: 6),
                                          child: Text(
                                            '\${item.quantity}x \${item.name} (S\${item.seatNumber})',
                                            style:
                                                const TextStyle(fontSize: 13),
                                          ),
                                        ),
                                      )
                                      .toList(),
                                ),
                              ),
                              if (isReady)
                                SizedBox(
                                  width: double.infinity,
                                  child: FilledButton(
                                    onPressed: () =>
                                        pos.markTicketServed(ticket.id),
                                    child: const Text('Confirm Served'),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
`;

  return [
    {
      path: 'README.md',
      language: 'markdown',
      summary: 'Windows setup instructions next to RMS-BMC & REST API contract',
      content: readmeMd,
    },
    {
      path: 'pubspec.yaml',
      language: 'yaml',
      summary: 'Flutter dependencies (provider, http, shared_preferences, intl)',
      content: pubspecYaml,
    },
    {
      path: 'lib/main.dart',
      language: 'dart',
      summary: 'App entry point with landscape tablet lock & Material 3 theme',
      content: mainDart,
    },
    {
      path: 'lib/config/api_config.dart',
      language: 'dart',
      summary: 'RMS-BMC server URL, REST paths, tax & polling intervals',
      content: apiConfigDart,
    },
    {
      path: 'lib/models/waiter_model.dart',
      language: 'dart',
      summary: 'Waiter staff session data model',
      content: waiterModelDart,
    },
    {
      path: 'lib/models/table_model.dart',
      language: 'dart',
      summary: 'Floor dining table & status enum model',
      content: tableModelDart,
    },
    {
      path: 'lib/models/menu_item_model.dart',
      language: 'dart',
      summary: 'Menu dish & modifier group models',
      content: menuItemModelDart,
    },
    {
      path: 'lib/models/order_model.dart',
      language: 'dart',
      summary: 'Draft line items & fired kitchen ticket models',
      content: orderModelDart,
    },
    {
      path: 'lib/services/rms_api_service.dart',
      language: 'dart',
      summary: 'HTTP client for RMS-BMC PIN auth, tables, menu & orders',
      content: rmsApiServiceDart,
    },
    {
      path: 'lib/providers/waiter_pos_provider.dart',
      language: 'dart',
      summary: 'State management for waiter drafts, fire-to-kitchen & polling',
      content: waiterProviderDart,
    },
    {
      path: 'lib/screens/pin_login_screen.dart',
      language: 'dart',
      summary: '4-digit touch PIN keypad for waitstaff tablet login',
      content: pinLoginScreenDart,
    },
    {
      path: 'lib/screens/tablet_shell_screen.dart',
      language: 'dart',
      summary: 'Landscape NavigationRail shell for tablet viewports',
      content: tabletShellScreenDart,
    },
    {
      path: 'lib/screens/floor_plan_screen.dart',
      language: 'dart',
      summary: 'Zone-filtered dining floor plan table selector',
      content: floorPlanScreenDart,
    },
    {
      path: 'lib/screens/order_entry_screen.dart',
      language: 'dart',
      summary: 'Split-screen tablet menu catalog and live order ticket panel',
      content: orderEntryScreenDart,
    },
    {
      path: 'lib/screens/kitchen_queue_screen.dart',
      language: 'dart',
      summary: 'Active kitchen pass board with Confirm Served waiter action',
      content: kitchenQueueScreenDart,
    },
  ];
}

export async function downloadFlutterProjectZip(config: RmsApiConfig) {
  const files = generateFlutterProjectFiles(config);
  const pkgName =
    config.appName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_') || 'rms_bmc_waiter';

  const zip = new JSZip();
  const root = zip.folder(pkgName);
  if (!root) return;

  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${pkgName}_flutter.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

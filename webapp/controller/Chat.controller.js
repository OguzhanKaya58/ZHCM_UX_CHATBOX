/*global location history moment _*/
sap.ui.define([
	"zhcm/ux/chatbox/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"zhcm/ux/chatbox/model/formatter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
], function (BaseController, JSONModel, formatter, Filter, FilterOperator,) {
	"use strict";

	return BaseController.extend("zhcm.ux.chatbox.controller.Chat", {

		formatter: formatter,

		onInit: function () {
			var oViewModel = new JSONModel();
			this.setModel(oViewModel, "chatModel");
			this._pollTimer = null;
			this._startPolling(); // 10 saniyede bir toast
			this._initiateModel();
			this.getOwnerComponent()
				.getRouter()
				.getRoute("chat")
				.attachPatternMatched(
					this.onMatched,
					this
				);
		},
		_startPolling: function () {
			var oViewModel = this.getModel("chatModel"),
				that = this;
			// Eğer daha önce başlatılmışsa tekrar başlatma
			if (this._pollTimer) {
				return;
			}

			this._pollTimer = setInterval(function () {
				const sCnvid = oViewModel.getProperty("/Cnvid");
				if (sCnvid) {
					that.onGetMessageList(sCnvid);
				}
			}, 2000); // 10.000 ms = 10 sn
		},

		_stopPolling: function () {
			if (this._pollTimer) {
				clearInterval(this._pollTimer);
				this._pollTimer = null;
			}
		},
		_initiateModel: function () {
			var oViewModel = this.getModel("chatModel");
			oViewModel.setData({
				ConversationList: [],
				MessagesList: [],
				Me: "",
				Cnvid: "",
				message: "",
				Usrtx: ""
			})
		},
		onMatched: function (oEvent) {
			const sUsrtx = oEvent.getParameter("arguments")?.Usrtx || null;
			const oViewModel = this.getModel("chatModel");
			oViewModel.setProperty("/Me", sUsrtx);
			if (sUsrtx === null) {
				this.onNavBack();
			}
			this.openEmptyPage();
			this.getConversationList(sUsrtx);
		},

		onAfterRendering: function () {
			const oList = this.byId("messageList");
			if (oList) {
				setTimeout(() => {
					const dom = oList.getDomRef();
					if (dom) {
						dom.scrollTop = dom.scrollHeight;
					}
				}, 0);
			}
		},

		onExit: function () {
			this._stopPolling();
		},

		openEmptyPage: function () {
			var oFCL = this.byId("fcl"),
				oEmptyPage = this.byId("emptyDetailPage"),
				oList = this.byId("chatList");
			oFCL.toMidColumnPage(oEmptyPage.getId());
			oList.removeSelections(true);
		},

		onToggleMaster: function (oEvent) {
			var oFCL = this.byId("fcl");
			var oBtn = oEvent.getSource();
			var sLayout = oFCL.getLayout();

			if (sap.ui.Device.system.phone) {
				// Mobilde toggle, master görünümü yönetmez
				// Sadece geri/ileri icon güncelle
				if (sLayout === "TwoColumnsMidExpanded") {
					oFCL.setLayout("OneColumn"); // geri dön
					oBtn.setIcon("sap-icon://slim-arrow-left");
				} else {
					oFCL.setLayout("TwoColumnsMidExpanded");
					oBtn.setIcon("sap-icon://slim-arrow-right");
				}
			} else {
				// Desktop / Tablet
				if (sLayout === "TwoColumnsMidExpanded") {
					oFCL.setLayout("MidColumnFullScreen");
					oBtn.setIcon("sap-icon://slim-arrow-right");
				} else {
					oFCL.setLayout("TwoColumnsMidExpanded");
					oBtn.setIcon("sap-icon://slim-arrow-left");
				}
			}
		},

		getConversationList: function (sUsrtx) {
			var oModel = this.getModel(),
				oViewModel = this.getModel("chatModel"),
				sPath = "/ConversationSet",
				aFilters = [];
			aFilters.push(new Filter("User1", FilterOperator.EQ, sUsrtx));
			oModel.read(sPath, {
				filters: aFilters,
				success: function (oData) {
					const aResults = oData.results.map(oItem => {
						if (oItem.User1 === sUsrtx) {
							return {
								...oItem,
								User1: oItem.User2
							};
						}
						return oItem;
					});
					oViewModel.setProperty("/ConversationList", aResults);
				}.bind(this),
				error: function () {
					this._sweetToast(this.getText("ERROR"), "E");
				}.bind(this)
			});
		},
		onGetEmployees: function () {

			if (!this._userDialog) {
				this._userDialog = sap.ui.xmlfragment(
					"zhcm.ux.chatbox.fragment.UserListDialog",
					this
				);
				this.getView().addDependent(this._userDialog);
			}
			this._userDialog.open();

		},

		onEmployeeSelect: function (oEvent) {
			var oModel = this.getModel(),
				oViewModel = this.getModel("chatModel"),
				sMe = oViewModel.getProperty("/Me"),
				oSelectedObject = oEvent.getParameter("selectedContexts")[0].getObject(),
				oData = {
					User1: sMe,
					User2: oSelectedObject.Usrtx,
				};
			this.openBusyFragment();
			oModel.create("/ConversationSet", oData, {
				success: function (oData) {
					this.closeBusyFragment();
					this.getConversationList(sMe);
				}.bind(this),
				error: function (oError) {
					this.closeBusyFragment();
					this._sweetToast(this.getText("ERROR"), "E");
				}.bind(this),
			});
		},

		onGetMessageList: function (sCnvid) {
			const oModel = this.getModel(),
				oViewModel = this.getModel("chatModel"),
				sPath = "/MessagesSet",
				aFilters = [];
			aFilters.push(new Filter("Cnvid", FilterOperator.EQ, sCnvid));
			oModel.read(sPath, {
				filters: aFilters,
				success: function (oData) {
					oViewModel.setProperty("/MessagesList", oData.results);
				}.bind(this),
				error: function () {
					this._sweetToast(this.getText("ERROR"), "E");
				}.bind(this)
			});
		},

		onSelect: function (oEvent) {
			const oViewModel = this.getModel("chatModel"),
				oItem = oEvent.getParameter("listItem"),
				oContext = oItem.getBindingContext("chatModel"),
				sCnvid = oContext.getProperty("Cnvid"),
				oObject = oContext.getObject();
			oViewModel.setProperty("/Cnvid", sCnvid);
			oViewModel.setProperty("/Usrtx", oObject.User1);
			this.onGetMessageList(sCnvid);
			var oFCL = this.byId("fcl");
			// Seçilen detay sayfasını yükle
			var oDetailPage = this.byId("detailPage");
			// Eğer daha önce eklenmemişse, ekle
			if (!oFCL.getMidColumnPages().includes(oDetailPage)) {
				oFCL.addMidColumnPage(oDetailPage);
			}
			// Detay sayfasına geçiş yap
			oFCL.toMidColumnPage(oDetailPage.getId());
			// Layout’u iki sütuna aç
			oFCL.setLayout("TwoColumnsMidExpanded");
			this._scrollToBottom();
		},

		_scrollToBottom: function () {
			var oScroll = this.byId("scrollContId"); // ScrollContainer id
			setTimeout(function () {
				oScroll.scrollTo(0, 999999);
			}, 1000);

		},

		onSendMessages: function () {
			const oModel = this.getModel(),
				oViewModel = this.getModel("chatModel"),
				sMe = oViewModel.getProperty("/Me"),
				sCnvid = oViewModel.getProperty("/Cnvid"),
				sMessage = oViewModel.getProperty("/message"),
				oData = {
					Snder: sMe,
					Cnvid: sCnvid,
					Messg: sMessage
				};
			if (!sMessage) {
				this._sweetToast("Lüfen Mesaj Yazınız", "I");
				return;
			}
			this.openBusyFragment();
			oModel.create("/MessagesSet", oData, {
				success: function (oData) {
					this.closeBusyFragment();
					this.onGetMessageList(sCnvid);
					oViewModel.setProperty("/message", "");
					this._scrollToBottom();
				}.bind(this),
				error: function (oError) {
					this.closeBusyFragment();
					this._sweetToast(this.getText("ERROR"), "E");
				}.bind(this),
			});
		},


		openEmojiPickerTitle: function (oEvent) {
			this._openEmojiPickerWithContext(oEvent, "title");
		},


		_openEmojiPickerWithContext: function (oEvent, sField /* 'title' | 'description' */) {
			const btn = oEvent.getSource();

			// Aynı satırdaki hedef kontrol (Input/TextArea)
			const target = this._findSiblingInputBase(btn);

			// Satır bağlamı (gridModel path) — hedeften al; yoksa butondan
			const ctx = (target && target.getBindingContext("gridModel")) ||
				btn.getBindingContext("gridModel");

			this._emojiState = {
				path: ctx ? ctx.getPath() : null,              // örn: "/records/3"
				field: sField,                                   // "title" | "description"
				targetId: target ? target.getId() : null,        // caret'i geri koymak için
				sel: (function () {
					const d = target && target.getFocusDomRef && target.getFocusDomRef();
					if (d && typeof d.selectionStart === "number" && typeof d.selectionEnd === "number") {
						return { s: d.selectionStart, e: d.selectionEnd };
					}
					return { s: null, e: null };
				})()
			};

			if (!this._emojiPop) { this._buildEmojiPopover(); }
			this._emojiPop.openBy(btn);
		},

		/** Aynı kapsayıcıdaki (HBox/VBox) ilk Input/TextArea'yı bulur */
		_findSiblingInputBase: function (btn) {
			let p = btn.getParent();
			while (p && !p.getItems) p = p.getParent();    // getItems() olan en yakın kapsayıcıya çık
			if (!p || !p.getItems) return null;
			return p.getItems().find(c => c !== btn && c.isA && c.isA("sap.m.InputBase")) || null;
		},

		/** Popover'ı tek kez kur (senin carousel düzeninle) */
		_buildEmojiPopover: function () {
			const TOP = ["😀", "😁", "😂", "🤣", "😊", "😍", "🤔", "👍", "🙏", "🎉", "✨", "🔥",
				"✅", "❌", "⚠️", "💡", "📌", "📍", "📎", "🎯", "🥳", "👏", "😎", "🙌"];

			const pop = new sap.m.Popover(this.createId("emojiPop"), {
				placement: "Auto",
				contentWidth: "260px",
				title: "Emojiler"
			});

			const pages = [];
			for (let i = 0; i < TOP.length; i += 8) {
				const box = new sap.m.FlexBox({ wrap: "Wrap", justifyContent: "Start" });
				TOP.slice(i, i + 8).forEach(e =>
					box.addItem(new sap.m.Button({
						text: e, type: "Transparent", width: "3rem",
						press: this._onEmojiPick.bind(this, e)      // ← tek handler
					}))
				);
				pages.push(box);
			}

			pop.addContent(new sap.m.Carousel(this.createId("emojiCarousel"), {
				pages, height: "140px", width: "100%"
			}));

			this._emojiPop = pop;
			this.getView().addDependent(pop);
		},

		/**
		 * Emoji seçildi:
		 * - Kaydettiğimiz path/field'a göre DOĞRUDAN MODELE yaz
		 * - Mümkünse aynı kontrolü tekrar fokusla ve caret'i eklenen emojinin sonuna koy
		 */
		_onEmojiPick: function (emoji) {
			const st = this._emojiState || {};
			const mdl = this.getView().getModel("gridModel");
			if (!mdl || !st.path || !st.field) { this._emojiPop?.close(); return; }

			const fullPath = st.path + "/" + st.field;      // örn: "/records/3/description"
			const cur = mdl.getProperty(fullPath) || "";

			let next, pos;
			if (typeof st.sel?.s === "number" && typeof st.sel?.e === "number") {
				// Açarkenki caret'e göre ekle
				next = cur.slice(0, st.sel.s) + emoji + cur.slice(st.sel.e);
				pos = st.sel.s + emoji.length;
			} else {
				const sep = cur && !/\s$/.test(cur) ? " " : "";
				next = cur + sep + emoji;                     // caret alamadıysak sona ekle
				pos = next.length;
			}

			mdl.setProperty(fullPath, next);                // two-way → UI anında güncellenir

			// Aynı kontrol varsa caret'i geri koy
			const ctrl = st.targetId ? sap.ui.getCore().byId(st.targetId) : null;
			setTimeout(() => {
				if (ctrl && ctrl.getFocusDomRef) {
					const d = ctrl.getFocusDomRef();
					ctrl.focus();
					if (d?.setSelectionRange && typeof pos === "number") {
						try { d.setSelectionRange(pos, pos); } catch (e) { }
					}
				}
			}, 0);

			this._emojiPop?.close();
			this._emojiState = null;
		},

	});
});
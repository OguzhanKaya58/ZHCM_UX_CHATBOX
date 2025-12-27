/*global location history moment _*/
sap.ui.define([
	"zhcm/ux/chatbox/controller/BaseController",
	"sap/ui/model/json/JSONModel"
], function (BaseController, JSONModel, formatter) {
	"use strict";

	return BaseController.extend("zhcm.ux.chatbox.controller.Login", {

		formatter: formatter,

		onInit: function () {
			var oViewModel = new JSONModel();
			this.setModel(oViewModel, "login");
			this._initiateModel();
			this.getOwnerComponent()
				.getRouter()
				.getRoute("login")
				.attachPatternMatched(
					this.onMatched,
					this
				);
		},

		_initiateModel: function () {
			var oViewModel = this.getModel("login");
			oViewModel.setData({
				isRegister: false,
				user: {
					Usrtx: "",
					Passw: "",
					Gesch: "",
				},
				passwordRepeat: "",
			})
		},

		onMatched: function (oEvent) {
			this._initiateModel();
		},

		onSwitchMode: function () {
			var oModel = this.getModel("login");
			oModel.setProperty("/isRegister", !oModel.getProperty("/isRegister"));
		},

		onSubmit: function () {
			var oData = this.getModel("login").getData(),
				oModel = this.getModel();

			if (oData.isRegister && oData.user.Passw !== oData.passwordRepeat) {
				this._sweetToast("Şifreler uyuşmuyor", "E");
				return;
			}

			if (oData.isRegister) {
				this.openBusyFragment("PLEASE_WAIT_FOR_CREATED");
				oModel.create("/UserSet", oData.user, {
					success: function (oData) {
						this.closeBusyFragment();
						if (oData.Isapp) {
							this.getOwnerComponent().getRouter().navTo("chat", {
								Usrtx: oData.Usrtx
							});
						}
					}.bind(this),
					error: function (oError) {
						this.closeBusyFragment();
						this._sweetToast(this.getText("ERROR"), "E");
					}.bind(this),
				});
			} else {
				var sPath = oModel.createKey("/UserSet", {
					Usrtx: oData.user.Usrtx,
					Passw: oData.user.Passw
				});
				oModel.read(sPath, {
					success: function (oData) {
						if (oData.Isapp === 'X') {
							this.getOwnerComponent().getRouter().navTo("chat", {
								Usrtx: oData.Usrtx
							});
						} else {
							this._sweetToast(this.getText("ERROR_LOGIN"), "E");
						}
					}.bind(this),
					error: function () {
						this._sweetToast(this.getText("ERROR"), "E");
					}.bind(this)
				});
			}
		}

	});
});
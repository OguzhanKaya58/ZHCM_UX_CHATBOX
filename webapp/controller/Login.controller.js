/*global location history moment _*/
sap.ui.define([
	"zhcm/ux/chatbox/controller/BaseController",
	"sap/ui/model/json/JSONModel"
], function (BaseController, JSONModel, formatter) {
	"use strict";

	return BaseController.extend("zhcm.ux.chatbox.controller.Login", {

		formatter: formatter,

		onInit: function () {
			var oModel = new sap.ui.model.json.JSONModel({
				isRegister: false,
				nickname: "",
				password: "",
				passwordRepeat: ""
			});
			this.setModel(oModel, "login");
		},

		onSwitchMode: function () {
			var oModel = this.getModel("login");
			oModel.setProperty("/isRegister", !oModel.getProperty("/isRegister"));
		},

		onSubmit: function () {
			var oData = this.getModel("login").getData();

			if (oData.isRegister && oData.password !== oData.passwordRepeat) {
				sap.m.MessageToast.show("Şifreler uyuşmuyor");
				return;
			}

			// Login / Register servis çağrısı
		}

	});
});
sap.ui.define([
	"sap/ui/model/json/JSONModel",
	"sap/ui/Device"
], function (JSONModel, Device) {
	"use strict";

	return {

		createDeviceModel: function () {
			var oModel = new JSONModel(Device);
			oModel.setDefaultBindingMode("OneWay");
			return oModel;
		},

		requestModel: function () {
			const basePath = jQuery.sap.getModulePath("zhcm.ux.chatbox.images");
			const planeUrl = `${basePath}/plane.png`;
			var oModel = new JSONModel({
				busy: false,
				overTimeStatusLegend: [{
					"Status": "NEW",
					"Icon": "sap-icon://write-new",
					"Color": "#6c757d",
					"Text": "STATUS_NEW"
				}],
				planeUrl: planeUrl
			});

			oModel.setDefaultBindingMode("TwoWay");
			return oModel;
		},
		createFLPModel: function () {
			var fnGetUser = jQuery.sap.getObject("sap.ushell.Container.getUser"),
				bIsShareInJamActive = fnGetUser ? fnGetUser().isJamActive() : false,
				oModel = new JSONModel({
					isShareInJamActive: bIsShareInJamActive
				});
			oModel.setDefaultBindingMode("OneWay");
			return oModel;
		}
	};
});